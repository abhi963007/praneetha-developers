import { INSIGHT_ARTICLES } from '../sections/insights/InsightsGridSection';
import { PROPERTIES_DATA } from '../sections/properties/PropertiesListingSection';
import { LOCALITY_FAQS, NEARBY_AREAS } from './localities';
import { CONFIRMED_FAQS, ROUTES, SITE_URL, absolute, getSeo } from './meta';

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function sitemapXml(): string {
  const urls = ROUTES.map((route) => {
    const property = PROPERTIES_DATA.find((p) => route === `/property/${p.slug}`);
    const article = INSIGHT_ARTICLES.find((a) => route === `/blogs/${a.slug}`);
    const images = property
      ? [...property.slides.map((s) => s.src), ...(property.routeMap ? [property.routeMap.src] : [])]
      : article
        ? [article.image]
        : [];
    const list = images.map((src) => `\n    <image:image><image:loc>${xml(absolute(src))}</image:loc></image:image>`).join('');
    return `  <url>\n    <loc>${xml(absolute(route))}</loc>${list}\n  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>
`;
}

export const robotsTxt = () => `# Search engines and AI assistants (Google, Gemini, ChatGPT, Claude, Perplexity) may read the whole site.
User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap.xml
`;

/** Plain-text summary for AI assistants that look for it. Google does not use this file. */
export function llmsTxt(): string {
  const project = (p: (typeof PROPERTIES_DATA)[number]) =>
    `- [${p.name}](${absolute(`/property/${p.slug}`)}): ${p.location}. ${p.rooms}. ${p.scale}. Status: ${p.handover}.${p.rera ? ` ${p.rera}.` : ''}`;
  const group = (title: string, slug: string) =>
    `## ${title}\n\n${PROPERTIES_DATA.filter((p) => p.categorySlug === slug).map(project).join('\n')}`;
  const flagship = PROPERTIES_DATA[0];
  return `# Praneeta Developers

> Real estate developer of gated villa communities and apartments in West Hyderabad, Telangana, India. Registered as V Praneeta Developers Pvt. Ltd. Founder and Managing Director: V. Devula Nayak.

- Phone: +91 6293 222 333
- Email: info@praneetadevelopers.in
- Corporate office: Trendz Orbit, Lumbini Avenue, Gachibowli, Hyderabad 500032
- Sales and marketing office: 3rd Floor, Vista Hermosa, Lumbini Enclave, Backside Preston Prime Mall, Gachibowli, Hyderabad 500032

## New launch: ${flagship.name}

${flagship.overview}

- Location: ${flagship.location}, West Hyderabad (17.522731, 78.196989)
- ${flagship.rera}

${group('Ongoing projects', 'ongoing')}

${group('Upcoming projects', 'upcoming')}

${group('Completed projects', 'completed')}

## Areas

Buyers searching for villas in ${NEARBY_AREAS.join(', ')} can compare Praneeta communities in Kardanur, Mokila and Shankarpally: ${absolute('/villas-in-west-hyderabad')}

## Common questions

${[...CONFIRMED_FAQS, ...LOCALITY_FAQS].map((f) => `### ${f.q}\n\n${f.a}`).join('\n\n')}

## Guides

${INSIGHT_ARTICLES.map((a) => `- [${a.title}](${absolute(`/blogs/${a.slug}`)}): ${getSeo(`/blogs/${a.slug}`).description}`).join('\n')}
`;
}
