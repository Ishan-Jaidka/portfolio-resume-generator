import Portfolio, { pageMetadata } from '@/components/Portfolio';

export const dynamic = 'force-static';
export function generateMetadata() { return pageMetadata('fde'); }

export default function Page() {
  return <Portfolio role="fde" />;
}
