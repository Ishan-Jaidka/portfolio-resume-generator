import { dateRange, type Bullet, type TextRun } from './content';
import { getPage, type Role } from './variants';

export const routes = [undefined, 'fde', 'swe'] as const;
type Page = ReturnType<typeof getPage>;

function runs(items: TextRun[]) {
  return items.map(({ text, url }) => url ? '[' + text + '](' + url + ')' : text).join('');
}

function bullets(items: Bullet[], indent = ''): string[] {
  return items.flatMap(item => [
    indent + '- ' + runs(item.runs),
    ...bullets(item.children ?? [], indent + '  '),
  ]);
}

function profiles({ config, content }: Page) {
  return config.contacts.links.map(key => content.profile.links[key]);
}

export function person(page: Page) {
  const { content, config } = page;
  const current = config.sections.some(s => s.id === 'experience')
    && content.experience.find(job => !job.endDate);
  return {
    '@context': 'https://schema.org', '@type': 'Person',
    name: content.profile.name, url: config.site.url,
    sameAs: profiles(page).map(link => link.url),
    ...(current && {
      jobTitle: current.role,
      worksFor: { '@type': 'Organization', name: current.company },
    }),
  };
}

export function guide() {
  const page = getPage();
  const { content, config } = page;
  const lines = ['# ' + content.profile.name, '', '> ' + config.hero.description, '', '## Portfolio', ''];
  for (const role of routes) {
    const { home, config: { hero } } = getPage(role);
    const url = new URL(home, config.site.url).href;
    const label = role ? hero.eyebrow : 'Overview';
    lines.push('- [' + label + '](' + url + '): ' + hero.intro,
      '- [' + label + ' resume (Markdown)](' + url + 'resume.md)');
  }
  if (config.sections.some(section => section.id === 'projects') && content.projects.length) {
    lines.push('', '## Projects', '');
    for (const project of content.projects) {
      const link = project.links?.find(item => item.url) ?? project.description.find(item => item.url);
      const url = link?.url ?? new URL('/#projects', config.site.url).href;
      lines.push('- [' + (project.displayName ?? project.name) + '](' + url + '): ' + runs(project.description));
    }
  }
  lines.push('', '## Optional', '', '- [Full homepage text](' + new URL('/llms-full.txt', config.site.url) + ')',
    ...profiles(page).map(link => '- ' + runs([link])));
  return lines.join('\n') + '\n';
}

export function resume(role?: Role) {
  const page = getPage(role);
  const { home, config, content, skills } = page;
  const { hero, contacts } = config;
  const { profile } = content;
  const base = new URL(home, config.site.url).href;
  const blocks = ['# ' + profile.name, hero.eyebrow + ' · ' + profile.address,
    hero.intro, hero.description, [
      '[Portfolio](' + base + ')', '[Resume PDF](' + base + 'resume.pdf)',
      ...profiles(page).map(link => runs([link])),
      contacts.showEmail && '[Email](mailto:' + profile.email + ')',
      contacts.showPhone && profile.phone,
      contacts.showMiscellaneous && profile.miscellaneous.text,
    ].filter(Boolean).join(' · ')];

  for (const section of config.sections) {
    blocks.push('## ' + section.title);
    switch (section.id) {
      case 'skills':
        blocks.push(content.skills.map(s => '- **' + s.label + '**: ' +
          s.groups.flatMap(g => g.items).join(', ')).join('\n'));
        break;
      case 'experience':
        if (skills.length) blocks.push('**Skills**: ' + skills.join(', '));
        for (const job of content.experience) {
          blocks.push('### ' + job.company + ' — ' + job.role,
            job.location + ' · ' + dateRange(job.startDate, job.endDate));
          const variant = config.experience.role;
          if (variant !== 'fde' || job.bullets.length !== 1) {
            blocks.push(job.summary[variant ?? 'general'] ?? job.summary.general);
          }
          blocks.push(bullets(job.bullets).join('\n'));
        }
        break;
      case 'projects':
        for (const project of content.projects) {
          blocks.push('### ' + (project.displayName ?? project.name), runs(project.description));
          if (project.links?.length) blocks.push(project.links.map(link => runs([link])).join(' · '));
        }
        break;
      case 'education':
        for (const e of content.education) {
          blocks.push([e.institution, e.degree, e.honors, e.gpa && 'GPA ' + e.gpa,
            dateRange(e.startDate, e.endDate)].filter(Boolean).join(' · '));
        }
        break;
      case 'interests':
        blocks.push(content.interests.join(' · '));
    }
  }
  return blocks.filter(Boolean).join('\n\n') + '\n';
}
