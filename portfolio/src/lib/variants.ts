import { readFileSync } from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import { cache } from 'react';
import { parse } from 'yaml';
import { getContent } from './content';
import { getPortfolioConfig } from './portfolio';

export type Role = 'fde' | 'swe';
interface Variant {
  title: string;
  intro: string;
  description: string;
  highlights: string[];
  projects: string[];
  skills: string[];
}

export const getPage = cache((role?: Role) => {
  const content = getContent();
  const config = getPortfolioConfig();
  if (!role) return { content, config, home: '/', title: content.profile.name, skills: [] };

  const dir = path.resolve(process.cwd(), '../content/variants');
  const variant: unknown = parse(readFileSync(path.join(dir, role + '.yaml'), 'utf8'));
  const schema = JSON.parse(readFileSync(path.join(dir, 'schema.json'), 'utf8'));
  const ajv = new Ajv2020({ allErrors: true });
  if (!ajv.validate<Variant>(schema, variant)) throw new Error(role + ': ' + ajv.errorsText());

  const ids = content.experience.flatMap(job => job.bullets.map(b => b.id));
  const skills = content.skills.flatMap(group => group.groups.flatMap(g => g.items));
  for (const id of variant.highlights) {
    if (ids.filter(key => key === id).length !== 1) throw new Error('Missing or duplicate highlight: ' + id);
  }
  for (const skill of variant.skills) {
    if (!skills.includes(skill)) throw new Error('Unknown skill: ' + skill);
  }
  const projects = variant.projects.map(name => {
    const project = content.projects.find(item => item.name === name);
    if (!project) throw new Error('Unknown project: ' + name);
    return project;
  });
  const rank = (id?: string) => {
    const index = variant.highlights.indexOf(id ?? '');
    return index < 0 ? Infinity : index;
  };
  const experience = content.experience.map(job => ({
    ...job, bullets: [...job.bullets].sort((a, b) => rank(a.id) - rank(b.id)),
  }));
  return {
    home: '/' + role + '/',
    title: content.profile.name + ' | ' + variant.title,
    skills: variant.skills,
    content: { ...content, projects, experience },
    config: {
      ...config,
      hero: { ...config.hero, eyebrow: variant.title, intro: variant.intro, description: variant.description },
      experience: { previewBullets: 1, expandLabel: 'Additional details' },
    },
  };
});
