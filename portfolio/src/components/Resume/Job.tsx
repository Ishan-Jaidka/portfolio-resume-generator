import { dateRange, type Experience } from '@/lib/content';
import type { PortfolioConfig } from '@/lib/portfolio';
import { Bullets, RichText } from '@/components/RichText';

export default function Job({ data, lead, display }: {
  data: Experience;
  lead: boolean;
  display: PortfolioConfig['experience'];
}) {
  const singleBullet = display.role === 'fde' && data.bullets.length === 1;
  const summary = data.summary[display.role ?? 'general'] ?? data.summary.general;
  return <article className={`jobs-container jobs-container--${lead ? 'lead' : 'primary'}${!data.endDate ? ' jobs-container--current' : ''}`}>
    <span className="job-marker" aria-hidden="true" />
    <p className="daterange">{dateRange(data.startDate, data.endDate)}</p>
    <div className="job-body">
      <header>
        <h3><span className="job-company">{data.company}</span><span className="job-position">{data.role}</span></h3>
        <p className="job-location">{data.location}</p>
      </header>
      <p className="job-summary">
        {singleBullet
          ? <RichText runs={data.bullets[0].runs} />
          : summary.split('**').map((part, index) => index % 2 ? <strong key={index}>{part}</strong> : part)}
      </p>
      {!singleBullet && <details className="job-details">
        <summary>{display.expandLabel}<span className="sr-only"> at {data.company}</span></summary>
        <Bullets items={data.bullets} />
      </details>}
    </div>
  </article>;
}
