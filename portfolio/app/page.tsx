import Portfolio, { pageMetadata } from '@/components/Portfolio';

export const dynamic = 'force-static';
export function generateMetadata() { return pageMetadata(); }

export default function Page() {
  return <Portfolio />;
}
