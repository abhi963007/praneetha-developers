import { SITE_NAME, absolute, type Seo } from './meta';

interface Tag {
  tag: 'meta' | 'link' | 'script';
  attrs: Record<string, string>;
  text?: string;
}

/** The head tags for a page, shared by the build (HTML files) and the browser (moving between pages). */
export function headTags(seo: Seo): Tag[] {
  const url = absolute(seo.path);
  const image = absolute(seo.image);
  const meta = (key: 'name' | 'property', id: string, content: string): Tag => ({ tag: 'meta', attrs: { [key]: id, content } });
  return [
    meta('name', 'description', seo.description),
    ...(seo.keywords ? [meta('name', 'keywords', seo.keywords)] : []),
    meta('name', 'robots', seo.index ? 'index, follow, max-image-preview:large, max-snippet:-1' : 'noindex, follow'),
    ...(seo.index ? [{ tag: 'link' as const, attrs: { rel: 'canonical', href: url } }] : []),
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:locale', 'en_IN'),
    meta('property', 'og:type', seo.type),
    meta('property', 'og:url', url),
    meta('property', 'og:title', seo.title),
    meta('property', 'og:description', seo.description),
    meta('property', 'og:image', image),
    meta('property', 'og:image:alt', seo.imageAlt),
    meta('name', 'twitter:card', 'summary_large_image'),
    ...(seo.schema.length
      ? [
          {
            tag: 'script' as const,
            attrs: { type: 'application/ld+json' },
            text: JSON.stringify({ '@context': 'https://schema.org', '@graph': seo.schema }).replace(/</g, '\\u003c'),
          },
        ]
      : []),
  ];
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function headHtml(seo: Seo): string {
  const tags = headTags(seo).map(({ tag, attrs, text }) => {
    const list = Object.entries(attrs).map(([k, v]) => ` ${k}="${escape(v)}"`).join('');
    return `<${tag}${list} data-seo>${tag === 'script' ? `${text}</script>` : ''}`;
  });
  return [`<title>${escape(seo.title)}</title>`, ...tags].join('\n    ');
}

export function applyHead(seo: Seo) {
  document.title = seo.title;
  const fresh = headTags(seo).map(({ tag, attrs, text }) => {
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    el.setAttribute('data-seo', '');
    if (text) el.textContent = text;
    return el;
  });
  document.head.querySelectorAll('[data-seo]').forEach((el) => el.remove());
  document.head.append(...fresh);
}
