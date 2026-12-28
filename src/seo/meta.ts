import { FAQ_ITEMS } from '../components/FaqSection';
import { LOCALITY_FAQS, LOCALITY_KEYWORDS, MARKET_KEYWORDS, NEARBY_AREAS, PROJECT_AREAS } from './localities';
import { INSIGHT_ARTICLES, type InsightArticle } from '../sections/insights/InsightsGridSection';
import { PROPERTIES_DATA, type PropertyItem } from '../sections/properties/PropertiesListingSection';

/**
 * Everything search engines, AI assistants and link previews read about each page.
 * Titles stay near 60 characters and descriptions near 155 so they are shown whole.
 * Keywords per page follow the client's SEO keyword strategy (21 Dec 2026).
 */
export const SITE_URL = 'https://praneetadevelopers.in';
export const SITE_NAME = 'Praneeta Developers';

type Json = Record<string, unknown>;

export interface Seo {
  /** The one address this page should be known by. */
  path: string;
  title: string;
  description: string;
  /** Google ignores this tag; kept because the client asked for the keywords on the pages. */
  keywords?: string;
  image: string;
  imageAlt: string;
  type: 'website' | 'article';
  /** False for addresses that must stay out of search results. */
  index: boolean;
  schema: Json[];
}

export const absolute = (path: string) => `${SITE_URL}${path === '/' ? '/' : path}`;
const ORG_ID = `${SITE_URL}/#organization`;
const SITE_ID = `${SITE_URL}/#website`;

/* ---------- Pages ---------- */

interface PageText {
  title: string;
  description: string;
  name: string;
}

const PAGES: Record<string, PageText> = {
  '/': {
    name: 'Home',
    title: 'Praneeta Developers | Gated Villas in West Hyderabad',
    description:
      "Praneeta's Lakshmi Homes: new gated G+1 villas in Kardanur on the 100 ft Radial Road, 5 mins from ORR Exit 2A. See all villa projects and book a site visit.",
  },
  '/about-us': {
    name: 'About Us',
    title: 'About Praneeta Developers | Villa Builders in Hyderabad',
    description:
      'Led by founder V. Devula Nayak, with 20 years in Hyderabad real estate, Praneeta Developers builds gated villa communities in Kardanur, Mokila and Shankarpally.',
  },
  '/properties': {
    name: 'Projects',
    title: 'Villa Projects in West Hyderabad | Praneeta Developers',
    description:
      'New, ongoing and completed gated community villas and apartments in Kardanur, Mokila, Kondakal and Shankarpally. Compare sizes, handover dates and approvals.',
  },
  '/category/ongoing': {
    name: 'Ongoing Projects',
    title: 'Ongoing Villa Projects near ORR Hyderabad | Praneeta',
    description:
      "Ongoing gated villas and apartments in West Hyderabad: Praneeta's Lakshmi Homes in Kardanur, Amity, The Patio, Santorini, Meridian and Singapur Town Phase II.",
  },
  '/category/upcoming': {
    name: 'Upcoming Projects',
    title: 'Upcoming Villa Projects in West Hyderabad | Praneeta',
    description:
      'Upcoming projects by Praneeta Developers: gated villas in Kondakal and Sheriguda, high-rise apartments and a mall and multiplex in Mokila, West Hyderabad.',
  },
  '/category/completed': {
    name: 'Completed Projects',
    title: 'Completed Villa Projects in Hyderabad | Praneeta',
    description:
      'Singapore Town Phase 1 in Shankarpally: 39 gated 3 BHK villas by Praneeta Developers, handed over in 2023 and fully sold out.',
  },
  '/villas-in-west-hyderabad': {
    name: 'Villas by Location',
    title: 'Villas in West Hyderabad near Kokapet, Kollur & ORR',
    description:
      'Gated villas in Kardanur, Mokila and Shankarpally for buyers searching Kokapet, Kollur, Velimala, Patancheru, Isnapur and ORR villas in West Hyderabad.',
  },
  '/gallery': {
    name: 'Gallery',
    title: 'Villa Photos, Renders and Site Progress | Praneeta Gallery',
    description:
      "See villa elevations, interiors, clubhouses and construction progress at Praneeta's Lakshmi Homes, Santorini, The Patio, Amity and other Hyderabad projects.",
  },
  '/become-a-partner': {
    name: 'Become a Partner',
    title: 'Land Joint Development in Hyderabad | Praneeta Developers',
    description:
      'Own land in West Hyderabad? Partner with Praneeta Developers for joint development, land sale or reviving a stalled project. Send your land details to our team.',
  },
  '/blogs': {
    name: 'Blogs',
    title: 'West Hyderabad Villa Buying Guides | Praneeta Blogs',
    description:
      'Guides for villa buyers in West Hyderabad: TG-RERA and HMDA checks, villas or apartments, building specifications, and the Mokila and Kardanur growth belt.',
  },
  '/contact-us': {
    name: 'Contact Us',
    title: 'Book a Villa Site Visit in Kardanur | Praneeta Developers',
    description:
      'Call +91 6293 222 333 or send an enquiry to visit Lakshmi Homes in Kardanur, 5 mins from ORR Exit 2A. Sales office in Gachibowli, Hyderabad.',
  },
  '/disclaimer': {
    name: 'Disclaimer',
    title: 'Disclaimer | Praneeta Developers',
    description: 'Notice on project information, architectural renders, pricing and TG-RERA and HMDA details published by Praneeta Developers.',
  },
  '/privacy-policy': {
    name: 'Privacy Policy',
    title: 'Privacy Policy | Praneeta Developers',
    description: 'How Praneeta Developers collects, uses and protects the contact details you share through enquiry forms and property alerts.',
  },
};

/* ---------- Projects ---------- */

interface ProjectText {
  title: string;
  description: string;
  image?: string;
  /** Only where the project's own map link gives an exact point. */
  geo?: [number, number];
}

const PROJECTS: Record<string, ProjectText> = {
  'lakshmi-homes-kardanur': {
    title: "Praneeta's Lakshmi Homes | Villas in Kardanur, ORR Exit 2A",
    description:
      'Gated G+1 villas on the Kardanur - Isnapur 100 ft Radial Road, 5 mins from ORR Exit 2A. 60, 40 and 30 ft roads and a clubhouse. Schedule a site visit.',
    image: 'lakshmi-homes',
    geo: [17.522731, 78.196989],
  },
  'amity-villas-mokila': {
    title: 'Amity Villas, Mokila | 5 BHK Triplex Gated Villas',
    description:
      '76 gated 5 BHK triplex villas on 6.5 acres in Mokila, about 3,300 sq ft on 200 sq yd plots. TG-RERA P02400006593. Handover planned for May 2027.',
    image: 'amity-villas',
    geo: [17.4432784, 78.197134],
  },
  'the-patio-mokila': {
    title: 'The Patio Villas, Mokila | 5 BHK Courtyard Villas',
    description:
      '175 courtyard villas of 4,254 to 4,615 sq ft in a 20.2-acre Mokila township with a 40,000 sq ft clubhouse. TG-RERA registered. Handover planned for Dec 2027.',
    image: 'the-patio',
    geo: [17.445401, 78.194656],
  },
  'santorini-villas-mokila': {
    title: 'Santorini Villas, Mokila | 5 BHK Villas with Home Theatre',
    description:
      '231 Greek-inspired 5 BHK villas on 23 acres in Mokila, 3,277 to 4,051 sq ft, each with a home theatre. TG-RERA P02400009246. Handover planned for Dec 2027.',
    image: 'santorini-villas',
    geo: [17.4264796, 78.1886613],
  },
  'meridian-kondakal': {
    title: 'Praneeta Meridian | 3 BHK Flats in Kondakal near Mokila',
    description:
      '88 flats of 3 BHK in one 11-floor tower at Kondakal, near Mokila: 1,900 to 2,750 sq ft with a clubhouse. TG-RERA P02400011518. Handover planned for Dec 2028.',
    image: 'meridian',
  },
  'singapur-town-phase-2': {
    title: 'Singapur Town Phase II | 4 BHK Villas in Shankarpally',
    description:
      '35 gated 4 BHK villas on 150 sq yd plots in Shankarpally, 2,290 to 2,323 sq ft with a terrace home theatre. TG-RERA P02400009800. Handover planned for Dec 2027.',
    image: 'singapur-town-phase-2',
  },
  'singapur-town-phase-1': {
    title: 'Singapore Town Phase 1, Shankarpally | Completed Villas',
    description: 'A completed 2.5-acre gated community of 39 villas (3 BHK) in Shankarpally by Praneeta Developers. Handed over in 2023 and fully sold out.',
    image: 'singapore-town-phase-1',
  },
  'upcoming-mall-multiplex-mokila': {
    title: 'Mall and Multiplex in Mokila (Upcoming) | Praneeta',
    description: 'An upcoming retail, dining and multi-screen cinema destination in Mokila, West Hyderabad, by Praneeta Developers. Now at the planning stage.',
  },
  'upcoming-high-rise-apartment-mokila': {
    title: 'High-Rise Apartments in Mokila (Upcoming) | Praneeta',
    description: 'An upcoming high-rise apartment community in Mokila, West Hyderabad, with a clubhouse and podium greens, close to ORR Exit 2. Approvals in process.',
  },
  'villa-project-kondakal-sheriguda': {
    title: 'Affordable Villas in Kondakal (Upcoming) | Praneeta',
    description: 'An upcoming gated villa community planned in Kondakal, West Hyderabad, with wide avenues, landscaped parks and a clubhouse. Approvals in process.',
  },
  'villa-project-sheriguda': {
    title: 'Villas in Sheriguda, West Hyderabad (Upcoming) | Praneeta',
    description: 'An upcoming villa project by Praneeta Developers at Sheriguda in West Hyderabad. Register your interest to receive the details first.',
  },
};

/* ---------- Blogs ---------- */

const ARTICLES: Record<string, { title: string; description: string }> = {
  'mokila-shankarpally-premier-villa-destination': {
    title: 'Why Buy a Villa in Mokila or Shankarpally? | Praneeta',
    description: 'Commute times to Neopolis and the Financial District, road widths and low-density living: why families choose the Mokila, Kardanur and Shankarpally belt.',
  },
  'definitive-homebuyer-checklist-tg-rera-communities': {
    title: 'TG-RERA Checklist for Hyderabad Villa Buyers | Praneeta',
    description: 'What to verify before booking a gated villa in Telangana: TG-RERA registration, HMDA layout sanction and bank approvals, explained step by step.',
  },
  'apartments-vs-independent-villas-appreciation-2026': {
    title: 'Villa or Apartment in West Hyderabad? 2026 Comparison',
    description: 'How land share, density, amenities and possession dates compare between gated villas and luxury apartments in West Hyderabad in 2026.',
  },
  'courtyard-villas-clubhouses-deccan-living': {
    title: 'Courtyard Villas in Mokila: Why Families Choose Them',
    description: 'Open courtyards, large clubhouses, home theatres and Vaastu layouts: what modern gated villa communities in Mokila offer multi-generation families.',
  },
  'specifications-materials-praneeta-home': {
    title: 'Villa Construction Specifications | Inside a Praneeta Home',
    description: 'The structure, brickwork, tiles, doors, plumbing and electrical brands used in a Praneeta villa, from the RCC frame to RAK Ceramics and Legrand.',
  },
  'naredco-nri-one-expos-global-outreach': {
    title: 'Praneeta Developers at NAREDCO and NRI ONE Expos',
    description: 'Where Praneeta Developers met home buyers and NRI families: NAREDCO Hyderabad and NRI ONE expos in the USA, Dubai and Singapore, 2023 to 2026.',
  },
};

/* ---------- Structured data ---------- */

const address = (street: string) => ({
  '@type': 'PostalAddress',
  streetAddress: street,
  addressLocality: 'Hyderabad',
  addressRegion: 'Telangana',
  postalCode: '500032',
  addressCountry: 'IN',
});

const ORGANIZATION: Json = {
  '@type': ['Organization', 'RealEstateAgent'],
  '@id': ORG_ID,
  name: SITE_NAME,
  legalName: 'V Praneeta Developers Pvt. Ltd.',
  alternateName: ['Praneetha Developers', 'Pranitha Developers'],
  url: absolute('/'),
  logo: absolute('/images/praneeta-logo.png'),
  image: absolute('/images/og/lakshmi-homes.jpg'),
  description: 'Real estate developer of gated villa communities and apartments in West Hyderabad, including Kardanur, Mokila, Kondakal and Shankarpally.',
  telephone: '+91 6293 222 333',
  email: 'info@praneetadevelopers.in',
  address: address('Trendz Orbit, Lumbini Avenue, Gachibowli'),
  location: {
    '@type': 'Place',
    name: 'Praneeta Developers Sales & Marketing Office',
    address: address('3rd Floor, Vista Hermosa, Lumbini Enclave, Backside Preston Prime Mall, Gachibowli'),
    geo: { '@type': 'GeoCoordinates', latitude: 17.432022, longitude: 78.374023 },
  },
  founder: { '@type': 'Person', name: 'V. Devula Nayak', jobTitle: 'Founder & Managing Director' },
  areaServed: [...new Set(['Kardanur', 'Mokila', 'Shankarpally', 'Kondakal', 'Sheriguda', ...NEARBY_AREAS, 'West Hyderabad'])].map((name) => ({ '@type': 'Place', name })),
};

const WEBSITE: Json = {
  '@type': 'WebSite',
  '@id': SITE_ID,
  url: absolute('/'),
  name: SITE_NAME,
  inLanguage: 'en-IN',
  publisher: { '@id': ORG_ID },
};

const breadcrumbs = (trail: { name: string; path: string }[]): Json => ({
  '@type': 'BreadcrumbList',
  itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: absolute(t.path) })),
});

const projectList = (items: PropertyItem[]): Json => ({
  '@type': 'ItemList',
  itemListElement: items.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: absolute(`/property/${p.slug}`) })),
});

/** The compliance answer is left out until Lakshmi Homes' HMDA and TG-RERA approvals are confirmed. */
const isConfirmed = (item: { q: string }) => !/TG-RERA compliant/.test(item.q);
export const CONFIRMED_FAQS = FAQ_ITEMS.filter(isConfirmed);

const faqPage = (items: { q: string; a: string }[]): Json => ({
  '@type': 'FAQPage',
  mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

/** Pages that carry the locality keywords. */
const keywordsFor = (path: string) =>
  ['/', '/properties', '/villas-in-west-hyderabad'].includes(path) ? [...LOCALITY_KEYWORDS, ...MARKET_KEYWORDS].join(', ') : undefined;

function projectSchema(p: PropertyItem, text: ProjectText): Json {
  const type =
    p.slug === 'upcoming-mall-multiplex-mokila'
      ? 'ShoppingCenter'
      : /flats|apartment/i.test(p.rooms)
        ? 'ApartmentComplex'
        : 'GatedResidenceCommunity';
  const units = /(\d+) (?:Villas|Flats)/.exec(p.rooms)?.[1];
  const rera = p.rera?.match(/P0\d{10}/g);
  return {
    '@type': type,
    '@id': `${absolute(`/property/${p.slug}`)}#project`,
    name: p.name,
    description: p.overview,
    url: absolute(`/property/${p.slug}`),
    image: p.slides.slice(0, 6).map((s) => absolute(s.src)),
    address: { '@type': 'PostalAddress', addressLocality: p.location, addressRegion: 'Telangana', addressCountry: 'IN' },
    ...(text.geo && { geo: { '@type': 'GeoCoordinates', latitude: text.geo[0], longitude: text.geo[1] } }),
    amenityFeature: p.highlights.map((name) => ({ '@type': 'LocationFeatureSpecification', name, value: true })),
    ...(type === 'ApartmentComplex' && units && { numberOfAccommodationUnits: Number(units) }),
    ...(rera && { identifier: rera.map((value) => ({ '@type': 'PropertyValue', propertyID: 'TG-RERA', value })) }),
  };
}

const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const isoMonth = (date: string) => {
  const [month, year] = date.split(' ');
  return `${year}-${String(MONTHS.indexOf(month) + 1).padStart(2, '0')}`;
};

const articleSchema = (a: InsightArticle): Json => ({
  '@type': 'BlogPosting',
  headline: a.title,
  description: a.summary,
  image: absolute(a.image),
  datePublished: isoMonth(a.date),
  articleSection: a.category,
  inLanguage: 'en-IN',
  mainEntityOfPage: absolute(`/blogs/${a.slug}`),
  author: { '@id': ORG_ID },
  publisher: { '@id': ORG_ID },
});

/* ---------- Lookup ---------- */

const DEFAULT_IMAGE = '/images/og/lakshmi-homes.jpg';
const DEFAULT_IMAGE_ALT = "East-facing G+1 villa at Praneeta's Lakshmi Homes, Kardanur";

/** Old or duplicate addresses. The same list is in vercel.json as permanent redirects. */
const ALIASES: Record<string, string> = {
  '/home': '/',
  '/licenses': '/',
  '/changelog': '/',
  '/style-guide': '/',
  '/instructions': '/',
  '/about': '/about-us',
  '/partner': '/become-a-partner',
  '/channel-partner': '/become-a-partner',
  '/insights': '/blogs',
  '/contact': '/contact-us',
  '/category/villas-ongoing': '/category/ongoing',
  '/category/apartments': '/category/ongoing',
  '/category/villas-upcoming': '/category/upcoming',
  '/category/plots-coming-soon': '/category/upcoming',
  '/category/villas-completed': '/category/completed',
};

function canonicalPath(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path.startsWith('/advisers/')) return '/about-us';
  return ALIASES[path] || path.replace(/^\/insights\//, '/blogs/');
}

export function getSeo(pathname: string): Seo {
  const path = canonicalPath(pathname);
  const graph = (...parts: Json[]) => [ORGANIZATION, WEBSITE, ...parts];
  const webPage = (title: string, description: string, type = 'WebPage'): Json => ({
    '@type': type,
    '@id': `${absolute(path)}#webpage`,
    url: absolute(path),
    name: title,
    description,
    inLanguage: 'en-IN',
    isPartOf: { '@id': SITE_ID },
    about: { '@id': ORG_ID },
  });
  const base = { path, image: DEFAULT_IMAGE, imageAlt: DEFAULT_IMAGE_ALT, type: 'website' as const, index: true };
  const home = { name: 'Home', path: '/' };

  const property = path.startsWith('/property/') && PROPERTIES_DATA.find((p) => path === `/property/${p.slug}`);
  if (property) {
    const text = PROJECTS[property.slug];
    return {
      ...base,
      ...(text.image && { image: `/images/og/${text.image}.jpg`, imageAlt: `${property.name}, ${property.location}` }),
      title: text.title,
      description: text.description,
      schema: graph(
        webPage(text.title, text.description),
        projectSchema(property, text),
        breadcrumbs([home, { name: 'Projects', path: '/properties' }, { name: property.name, path }])
      ),
    };
  }

  const article = path.startsWith('/blogs/') && INSIGHT_ARTICLES.find((a) => path === `/blogs/${a.slug}`);
  if (article) {
    const text = ARTICLES[article.slug];
    return {
      ...base,
      type: 'article',
      image: `/images/og/${article.slug}.jpg`,
      imageAlt: article.title,
      title: text.title,
      description: text.description,
      schema: graph(articleSchema(article), breadcrumbs([home, { name: 'Blogs', path: '/blogs' }, { name: article.title, path }])),
    };
  }

  const page = PAGES[path];
  if (!page) {
    return { ...base, path: '/', title: PAGES['/'].title, description: PAGES['/'].description, index: false, schema: [] };
  }
  const extra: Json[] = [];
  if (path === '/') extra.push(faqPage(CONFIRMED_FAQS));
  if (path === '/villas-in-west-hyderabad') {
    extra.push(faqPage(LOCALITY_FAQS));
    extra.push({
      '@type': 'ItemList',
      itemListElement: PROJECT_AREAS.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: `Villas in ${p.area}`, url: absolute(p.to) })),
    });
  }
  if (path === '/properties') extra.push(projectList(PROPERTIES_DATA));
  if (path.startsWith('/category/')) extra.push(projectList(PROPERTIES_DATA.filter((p) => path === `/category/${p.categorySlug}`)));
  if (path !== '/') {
    const parent = path.startsWith('/category/') ? [{ name: 'Projects', path: '/properties' }] : [];
    extra.push(breadcrumbs([home, ...parent, { name: page.name, path }]));
  }
  const type = { '/about-us': 'AboutPage', '/contact-us': 'ContactPage', '/properties': 'CollectionPage', '/blogs': 'CollectionPage' }[path];
  return { ...base, title: page.title, description: page.description, keywords: keywordsFor(path), schema: graph(webPage(page.title, page.description, type), ...extra) };
}

/** Every address that should be in search results. */
export const ROUTES: string[] = [
  ...Object.keys(PAGES),
  ...PROPERTIES_DATA.map((p) => `/property/${p.slug}`),
  ...INSIGHT_ARTICLES.map((a) => `/blogs/${a.slug}`),
];
