import type { Content } from '@/lib/content';

export default function Skills({ content }: { content: Content }) {
  return <dl className="role-skill-groups">
    {content.skills.map(({ label, groups }) => <div key={label}>
      <dt>{label}</dt>
      <dd>{groups.flatMap(group => group.items).map(item => <span key={item}>{item}</span>)}</dd>
    </div>)}
  </dl>;
}
