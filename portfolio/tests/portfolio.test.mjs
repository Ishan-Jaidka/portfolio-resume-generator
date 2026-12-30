import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { parse } from 'yaml';

const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
const yaml = (name) => parse(read(`../../content/${name}.yaml`));
const config = yaml('portfolio');
const ajv = new Ajv2020({ allErrors: true });
addFormats(ajv);
const validate = ajv.compile(JSON.parse(read('../portfolio.schema.json')));
const html = read('../.next/server/app/index.html').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');

function containsText(value) {
  assert.ok(html.includes(escape(value)), `Missing shared text: ${value}`);
}

test('portfolio config validates and rejects unsafe or invalid display settings', () => {
  assert.ok(validate(config), ajv.errorsText(validate.errors));
  for (const invalid of [
    { ...config, theme: { ...config.theme, accent: 'red; background:url(x)' } },
    { ...config, experience: { ...config.experience, expandLabel: '' } },
    { ...config, hero: { ...config.hero, portrait: { src: '/../secret', alt: 'invalid' } } },
    { ...config, sections: [{ id: 'unknown', title: 'Unknown', navLabel: null }] },
    { ...config, site: { ...config.site, resumeVariant: 'private' } },
    { ...config, typo: true },
  ]) assert.equal(validate(invalid), false);
});

test('the rendered page uses configured section order, headings, and portrait', () => {
  let previous = -1;
  for (const section of config.sections) {
    const position = html.indexOf(`id="${section.id}"`);
    assert.ok(position > previous, `Section out of order or absent: ${section.id}`);
    previous = position;
    containsText(section.title);
  }
  containsText(config.hero.eyebrow);
  containsText(config.hero.intro);
  containsText(config.hero.description);
  assert.ok(html.includes('rel="canonical" href="' + config.site.url + '/"'));
  assert.ok(html.includes('class="portfolio-identity" href="/"'));
  containsText(config.hero.portrait.alt);
  assert.ok(html.includes(`href="#${config.hero.primaryAction.section}"`));
});

test('homepage renders the selected resume sections and links in order', () => {
  if (config.site.resumeVariant) {
    const selected = read('../.next/server/app/' + config.site.resumeVariant + '.html');
    const resumeSections = page => [...page.matchAll(/<section id="(skills|experience|projects|education)"[^>]*>[\s\S]*?<\/section>/g)]
      .map(match => match[0]);
    assert.deepEqual(resumeSections(html), resumeSections(selected));
    return;
  }
  if (config.sections.some((section) => section.id === 'projects')) {
    for (const project of yaml('projects')) {
      containsText(project.name);
      for (const run of project.description) {
        containsText(run.text);
        if (run.url) assert.ok(html.includes(`href="${escape(run.url)}"`));
      }
    }
  }
  const checkBullet = (bullet) => {
    for (const run of bullet.runs) containsText(run.text);
    for (const child of bullet.children ?? []) checkBullet(child);
  };
  if (config.sections.some((section) => section.id === 'experience')) {
    for (const entry of yaml('experience')) {
      containsText(entry.company);
      for (const bullet of entry.bullets) checkBullet(bullet);
    }
    const expected = yaml('experience').length;
    assert.equal((html.match(/<details /g) ?? []).length, expected);
  }
});

test('contact visibility is independent of PDF flags and PDF bytes are preserved', () => {
  const profile = yaml('profile');
  assert.equal(html.includes('href="tel:'), config.contacts.showPhone);
  for (const key of config.contacts.links) assert.ok(html.includes(`href="${escape(profile.links[key].url)}"`));
  const downloads = [...html.matchAll(/href="([^"]*resume\.pdf)"/g)].map(match => match[1]);
  assert.deepEqual(downloads, Array(4).fill('/resume.pdf'));
  assert.deepEqual(readFileSync(new URL('../public/resume.pdf', import.meta.url)),
    readFileSync(new URL('../../resume/output/' + (config.site.resumeVariant ?? 'cv') + '.pdf', import.meta.url)));
});

for (const role of ['fde', 'swe']) {
  test(role + ' keeps all resume links, metadata and highlights in the selected role', () => {
    const variant = yaml('variants/' + role);
    const page = read('../.next/server/app/' + role + '.html').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    const home = '/' + role + '/';
    const links = [...page.matchAll(/href="([^"]*resume\.pdf)"/g)].map(match => match[1]);
    assert.deepEqual(links, Array(4).fill(home + 'resume.pdf'));
    assert.ok(page.includes('rel="canonical" href="' + config.site.url + home + '"'));
    assert.ok(page.includes('class="portfolio-identity" href="' + home + '"'));
    assert.ok(page.includes(escape(variant.intro)) && page.includes(escape(variant.title)));
    assert.ok(page.includes('<p class="hero-description">' + escape(variant.description) + '</p>'));
    if (variant.skillGroups) {
      const groups = [...page.matchAll(/<dt>(.*?)<\/dt><dd>(.*?)<\/dd>/g)];
      assert.deepEqual(groups.map(([, label, body]) => ({
        label, items: [...body.matchAll(/<span>(.*?)<\/span>/g)].map(match => match[1]),
      })), variant.skillGroups.map(g => ({ label: escape(g.label), items: g.items.map(escape) })));
    } else {
      assert.ok(page.includes(escape(variant.skills.join(' · '))));
    }
    assert.ok(page.indexOf('id="experience"') < page.indexOf('id="projects"'));
    if (variant.highlights) for (const job of yaml('experience')) {
      const first = variant.highlights.map(id => job.bullets.find(b => b.id === id)).find(Boolean);
      const positions = job.bullets.map(b => page.indexOf(escape(b.runs[0].text)));
      assert.ok(positions.every(pos => pos >= 0));
      assert.equal(Math.min(...positions), page.indexOf(escape(first.runs[0].text)));
    }
    const projects = variant.projects.map(name =>
      page.indexOf('<h3>' + escape(variant.projectTitles?.[name] ?? name) + '</h3>'));
    assert.ok(projects.every((pos, i) => pos > (projects[i - 1] ?? -1)));
    assert.equal((page.match(/class="project-card"/g) ?? []).length, projects.length);
    for (const name of variant.projects) {
      const project = yaml('projects').find(p => p.name === name);
      const description = variant.projectDescriptions?.[name] ?? project.description;
      assert.ok(page.includes('<p class="project-description">' + rich(description) + '</p>'));
      for (const link of project.links ?? []) assert.ok(page.includes('href="' + escape(link.url) + '"'));
    }
    assert.deepEqual(readFileSync(new URL('../public' + home + 'resume.pdf', import.meta.url)),
      readFileSync(new URL('../../resume/output/' + role + '.pdf', import.meta.url)));
  });
}

test('FDE follows resume section order and gives Skills its own navigation links', () => {
  const page = read('../.next/server/app/fde.html').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
  assert.match(page, /<a href="#experience" class="button">View experience/);
  assert.equal((page.match(/href="#skills">Skills<\/a>/g) ?? []).length, 2);
  const experience = page.match(/<section id="experience"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(experience?.includes('Microsoft') && !experience.includes('role-skill'));
  const skills = page.match(/<section id="skills"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(skills?.includes('id="skills-title"') && skills.includes('role-skill-groups'));
  const sections = [...page.matchAll(/<section id="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(sections, ['skills', 'experience', 'projects', 'education']);
  for (const entry of yaml('education')) {
    const degree = [entry.degree, entry.honors].filter(Boolean).join(', ');
    assert.ok(page.replaceAll('<!-- -->', '').includes(escape(degree)));
  }
});

function rich(runs) {
  return runs.map(run => {
    const label = run.underline ? '<u>' + escape(run.text) + '</u>' : escape(run.text);
    return run.url ? '<a href="' + escape(run.url) + '">' + label + '</a>' : '<span>' + label + '</span>';
  }).join('');
}

for (const route of ['index', 'fde', 'swe']) {
  const role = route === 'index' ? (config.site.resumeVariant ?? 'general') : route;
  test(route + ' shows summaries and complete accomplishment lists, with single FDE bullets inline', () => {
    if (!config.sections.some(s => s.id === 'experience')) return;
    const page = read('../.next/server/app/' + route + '.html');
    const jobs = yaml('experience');
    const overrides = role === 'general' ? undefined : yaml('variants/' + role).experience;
    const cards = [...page.matchAll(/<article class="jobs-container[^"]*">([\s\S]*?)<\/article>/g)];
    assert.equal(cards.length, jobs.length);
    jobs.forEach((job, i) => {
      const [before, details] = cards[i][1].split('<details class="job-details">');
      const override = overrides?.[job.company];
      const summary = override?.summary ?? job.summary[role] ?? job.summary.general;
      assert.ok(!before.includes('<ul'));
      if (role === 'fde' && override?.bullets.length === 1) {
        assert.ok(before.includes('<p class="job-summary">' + rich(override.bullets[0].runs) + '</p>'));
        assert.equal(details, undefined);
        return;
      }
      const expected = escape(summary).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      assert.ok(before.includes('<p class="job-summary">' + expected + '</p>'), job.company);
      assert.ok(details.startsWith('<summary>' + escape(config.experience.expandLabel)));
      if (override) {
        const items = [...details.matchAll(/<li>(.*?)<\/li>/g)].map(match => match[1]);
        assert.deepEqual(items, override.bullets.map(b => rich(b.runs)), job.company);
      } else {
        for (const bullet of job.bullets) assert.ok(details.includes(escape(bullet.runs[0].text)));
      }
    });
  });
}

test('static discovery files follow public portfolio variants and contact settings', () => {
  const output = name => read('../.next/server/app/' + name);
  const profile = yaml('profile');
  const guide = output('llms.txt.body');
  const sitemap = output('sitemap.xml.body');
  assert.ok(output('robots.txt.body').includes(new URL('/sitemap.xml', config.site.url).href));
  assert.equal(output('llms-full.txt.body'), output('resume.md.body'));
  for (const role of ['', 'fde', 'swe']) {
    const folder = role ? role + '/' : '';
    const base = new URL('/' + folder, config.site.url).href;
    const page = output((role || 'index') + '.html');
    const markdown = output(folder + 'resume.md.body');
    const person = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(person['@type'], 'Person');
    assert.equal(person.name, profile.name);
    assert.deepEqual(person.sameAs, config.contacts.links.map(key => profile.links[key].url));
    assert.ok(page.includes('rel="describedby" href="/llms.txt"'));
    assert.ok(page.includes('href="' + base + 'resume.md"'));
    assert.ok(guide.includes('](' + base + 'resume.md)'));
    assert.ok(sitemap.includes('<loc>' + base + '</loc>'));
    assert.ok(markdown.includes(role ? yaml('variants/' + role).intro : config.hero.intro));
    assert.ok(markdown.includes('](' + base + 'resume.pdf)'));
    assert.equal(markdown.includes('mailto:' + profile.email), config.contacts.showEmail);
    if (!config.contacts.showPhone && profile.phone) assert.ok(!markdown.includes(profile.phone));
    if (config.sections.some(s => s.id === 'experience')) {
      for (const job of yaml('experience')) assert.ok(markdown.includes(job.company));
    }
  }
});
