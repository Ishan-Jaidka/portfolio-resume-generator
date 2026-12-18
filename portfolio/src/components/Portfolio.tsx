import type { Metadata } from 'next';
import Header from '@/components/Template/Header';
import Hero from '@/components/Template/Hero';
import PageWrapper from '@/components/Template/PageWrapper';
import Section from '@/components/sections/Section';
import { sections } from '@/components/sections';
import { getPage, type Role } from '@/lib/variants';

export function pageMetadata(role?: Role): Metadata {
  const { title, home, config, content } = getPage(role);
  const description = config.hero.intro;
  const url = new URL(home, config.site.url);
  return {
    title, description, metadataBase: url, alternates: { canonical: url },
    authors: [{ name: content.profile.name }],
    openGraph: { title, description, url, type: 'website' },
  };
}

export default function Portfolio({ role }: { role?: Role }) {
  const { content, config, home, skills, skillGroups } = getPage(role);
  const current = content.experience.find(entry => !entry.endDate);
  const resumeHref = home + 'resume.pdf';
  return <>
    <Header name={content.profile.name} portrait={config.hero.portrait} home={home}
      sections={config.sections} resumeLabel={config.site.resumeLabel}
      resumeHref={resumeHref} showName={config.header.showName} />
    <PageWrapper mainClassName="page-main--hero" resumeHref={resumeHref}>
      <Hero profile={content.profile} current={current} config={config} resumeHref={resumeHref} />
      <div className="portfolio-sections">
        {config.sections.map(section => {
          const Component = sections[section.id];
          return <Section key={section.id} config={section}>
            {section.id === 'experience' && skills.length > 0 &&
              <p className="role-skills"><strong>Skills</strong> {skills.join(' · ')}</p>}
            {section.id === 'experience' && skillGroups.length > 0 &&
              <dl className="role-skill-groups" aria-label="Skills">
                {skillGroups.map(group => <div key={group.label}>
                  <dt>{group.label}</dt>
                  <dd>{group.items.map(item => <span key={item}>{item}</span>)}</dd>
                </div>)}
              </dl>}
            <Component content={content} config={config} />
          </Section>;
        })}
      </div>
    </PageWrapper>
  </>;
}
