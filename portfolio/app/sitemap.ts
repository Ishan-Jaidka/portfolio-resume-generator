import { routes } from '@/lib/discovery';
import { getPage } from '@/lib/variants';

export default function sitemap() {
  return routes.map(role => {
    const { home, config } = getPage(role);
    return { url: new URL(home, config.site.url).href };
  });
}
