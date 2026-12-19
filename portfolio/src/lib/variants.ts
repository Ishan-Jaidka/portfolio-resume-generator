import { readFileSync } from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { cache } from 'react';
import { parse } from 'yaml';
import { getContent, type Bullet, type Experience, type TextRun } from './content';
import { getPortfolioConfig } from './portfolio';

export type Role = 'fde' | 'swe';
interface SkillGroup { label: string; items: string[] }
interface RoleJob { summary?: string; bullets: (Bullet & { id: string })[] }
interface Variant {
  title: string;
  intro: string;
  description: string;
  highlights?: string[];
  experience?: Record<string, RoleJob>;
  projects: string[];
  projectTitles?: Record<string, string>;
  projectDescriptions?: Record<string, TextRun[]>;
  skills?: string[];
  skillGroups?: SkillGroup[];
}

function roleExperience(role: Role, jobs: Experience[], variant: Variant): Experience[] {
  const overrides = variant.experience;
  if (overrides) {
    if (Object.keys(overrides).length !== jobs.length) throw new Error('Expected one entry per employer');
    const seen = new Set<string>();
    return jobs.map(job => {
      const entry = overrides[job.company];
      if (!entry) throw new Error('Missing employer: ' + job.company);
      for (const bullet of entry.bullets) {
        if (seen.has(bullet.id)) throw new Error('Duplicate bullet id: ' + bullet.id);
        seen.add(bullet.id);
      }
      const summary = entry.summary ? { ...job.summary, [role]: entry.summary } : job.summary;
      return { ...job, summary, bullets: entry.bullets };
    });
  }

  // Shared variants show every accomplishment, with selected highlights first.
  const highlights = variant.highlights ?? [];
  const ids = jobs.flatMap(job => job.bullets.map(b => b.id));
  for (const id of highlights) {
    if (ids.filter(key => key === id).length !== 1) throw new Error('Missing or duplicate highlight: ' + id);
  }
  const rank = (id?: string) => {
    const index = highlights.indexOf(id ?? '');
    return index < 0 ? Infinity : index;
  };
  return jobs.map(job => ({
    ...job, bullets: [...job.bullets].sort((a, b) => rank(a.id) - rank(b.id)),
  }));
}

export const getPage = cache((route?: Role) => {
  const content = getContent();
  const config = getPortfolioConfig();
  const role = route ?? config.site.resumeVariant;
  if (!role) return { content, config, home: '/', title: content.profile.name, skills: [] };

  const dir = path.resolve(process.cwd(), '../content/variants');
  const variant: unknown = parse(readFileSync(path.join(dir, role + '.yaml'), 'utf8'));
  const schema = JSON.parse(readFileSync(path.join(dir, 'schema.json'), 'utf8'));
  const ajv = new Ajv2020({ allErrors: true });
  addFormats(ajv);
  if (!ajv.validate<Variant>(schema, variant)) throw new Error(role + ': ' + ajv.errorsText(ajv.errors));

  const skills = content.skills.flatMap(group => group.groups.flatMap(g => g.items));
  for (const skill of variant.skills ?? []) {
    if (!skills.includes(skill)) throw new Error('Unknown skill: ' + skill);
  }
  for (const name of Object.keys({ ...variant.projectTitles, ...variant.projectDescriptions })) {
    if (!variant.projects.includes(name)) throw new Error('Unselected project: ' + name);
  }
  const presentations = { ...config.projects };
  const projects = variant.projects.map(name => {
    const project = content.projects.find(item => item.name === name);
    if (!project) throw new Error('Unknown project: ' + name);
    // Keep the shared illustration, but show the resume's original link text.
    if (role === 'fde') presentations[name] = { ...presentations[name], linkLabels: undefined };
    return {
      ...project, displayName: variant.projectTitles?.[name],
      description: variant.projectDescriptions?.[name] ?? project.description,
    };
  });
  const experience = roleExperience(role, content.experience, variant);
  const education = content.education.map(entry => role === 'fde' && entry.honors
    ? { ...entry, degree: `${entry.degree}, ${entry.honors}`, honors: null }
    : entry);
  const sections = config.sections.filter(section => route !== 'fde' || section.id !== 'interests');
  const experienceIndex = sections.findIndex(section => section.id === 'experience');
  const hero = route
    ? { ...config.hero, eyebrow: variant.title, intro: variant.intro, description: variant.description }
    : config.hero;
  if (route === 'fde' && experienceIndex >= 0) {
    hero.primaryAction = { label: 'View experience', section: 'experience' };
  }
  if (variant.skillGroups) {
    const position = role === 'fde' ? 0 : experienceIndex + 1;
    sections.splice(position, 0, { id: 'skills', title: 'Tools and technologies', navLabel: 'Skills' });
  }
  const groupedSkills = variant.skillGroups?.map(({ label, items }) => ({ label, groups: [{ items }] }));
  return {
    home: route ? '/' + route + '/' : '/',
    title: content.profile.name + ' | ' + hero.eyebrow,
    skills: variant.skills ?? [],
    content: { ...content, projects, experience, education, skills: groupedSkills ?? content.skills },
    config: {
      ...config,
      hero,
      sections,
      projects: presentations,
      experience: { ...config.experience, role },
    },
  };
});
