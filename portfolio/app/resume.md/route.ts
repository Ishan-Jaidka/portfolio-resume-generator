import { resume } from '@/lib/discovery';

export const dynamic = 'force-static';

export function GET() {
  return new Response(resume(), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}
