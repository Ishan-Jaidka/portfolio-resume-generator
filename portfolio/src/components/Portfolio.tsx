import { person } from '@/lib/discovery';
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
  const page = getPage(role);
  const { content, config, home, skills } = page;
  const current = content.experience.find(entry => !entry.endDate);
  const resumeHref = home + 'resume.pdf';
  return <>
    <link rel="alternate" type="text/markdown" href={new URL(home + 'resume.md', config.site.url).href} />
    <link rel="describedby" href="/llms.txt" />
    <script type="application/ld+json" dangerouslySetInnerHTML={{
      __html: JSON.stringify(person(page)).replace(/</g, '\\u003c'),
    }} />
    <Header name={content.profile.name} portrait={config.hero.portrait} home={home}
      sections={config.sections} resumeLabel={config.site.resumeLabel}
      resumeHref={resumeHref} showName={config.header.showName} />
    <PageWrapper mainClassName="page-main--hero" resumeHref={resumeHref}>
      <Hero profile={content.profile} current={current} config={config} resumeHref={resumeHref} />
      <div className="portfolio-sections" data-role={config.experience.role === 'fde' ? 'fde' : undefined}>
        {config.sections.map(section => {
          const Component = sections[section.id];
          return <Section key={section.id} config={section}>
            {section.id === 'experience' && skills.length > 0 &&
              <p className="role-skills"><strong>Skills</strong> {skills.join(' · ')}</p>}
            <Component content={content} config={config} />
          </Section>;
        })}
      </div>
    </PageWrapper>
  </>;
}
