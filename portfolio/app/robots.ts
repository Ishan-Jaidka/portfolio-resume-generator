import { getPortfolioConfig } from '@/lib/portfolio';

export default function robots() {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: new URL('/sitemap.xml', getPortfolioConfig().site.url).href,
  };
}
