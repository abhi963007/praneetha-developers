import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { HeroSlider } from '../../components/HeroSlider';
import './home-portfolio.css';

const HERO_SLIDES = [
  {
    src: '/video/hero-lakshmi-launch.webp',
    portraitSrc: '/video/hero-lakshmi-launch-portrait.webp',
  },
];

const PRIMARY_CATEGORIES = [
  {
    to: '/property/lakshmi-nivas-kardanur',
    title: 'New Launch',
    subtitle: "Praneeta's Lakshmi Homes",
    tag: 'New Launch · Villas',
    image: '/images/projects/lakshmi/showcase-card.webp',
    links: [
      { label: 'Lakshmi Homes', to: '/property/lakshmi-nivas-kardanur' },
      { label: 'View All Ongoing', to: '/category/ongoing' },
    ],
  },
  {
    to: '/category/completed',
    title: 'Completed',
    subtitle: 'Singapore Town Phase I',
    tag: 'Delivered',
    image: '/images/projects/pst1/showcase-card.png',
    links: [{ label: 'Singapore Town Phase I', to: '/property/singapur-town-phase-1' }],
  },
  {
    to: '/category/ongoing',
    title: 'Ongoing',
    subtitle: 'Amity · The Patio · Santorini · Meridian',
    tag: 'Ongoing Portfolio',
    image: '/images/projects/amity/showcase-card.webp',
    links: [{ label: 'Explore Ongoing', to: '/category/ongoing' }],
  },
  {
    to: '/category/upcoming',
    title: 'Upcoming',
    subtitle: 'Mall & Multiplex\u00A0· Kodakal Villas\u00A0· High-Rise\u00A0· Sheriguda Villas',
    tag: 'Upcoming Portfolio',
    image: '/images/portfolio-apartments.jpg',
    links: [{ label: 'Explore Upcoming', to: '/category/upcoming' }],
  },
];

/** Tapered gold line and four-point star shown on each side of the NEW LAUNCH label. */
function HeroFlourish({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      className={`hero-launch__flourish${flip ? ' hero-launch__flourish--flip' : ''}`}
      viewBox="0 0 124 28"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M0 14 70 11.6 72 10.4 77 14 72 17.6 70 16.4z" />
      <path className="hero-launch__star" d="M110 1c1.3 8.4 4.6 11.7 13 13-8.4 1.3-11.7 4.6-13 13-1.3-8.4-4.6-11.7-13-13 8.4-1.3 11.7-4.6 13-13z" />
    </svg>
  );
}

interface HomeHeroAndCategoriesSectionProps {
  afterHero?: ReactNode;
}

export function HomeHeroAndCategoriesSection({ afterHero }: HomeHeroAndCategoriesSectionProps = {}) {
  return (
    <div className="section-wrap">
      <HeroSlider images={HERO_SLIDES}>
        {/* The whole banner is one link to the Lakshmi Homes project page. */}
        <Link
          to="/property/lakshmi-nivas-kardanur"
          className="hero-launch"
          aria-label="New Launch: Praneeta's Lakshmi Homes, Kardanur - Isnapur Radial Road. Kokapet - Velimala - Kardanur, Growth Belt of West Hyderabad. View project"
        >
          <div className="hero-launch__plaque">
            <p className="hero-launch__plaque-title">Kokapet - Velimala - Kardanur</p>
            <p className="hero-launch__plaque-sub">
              <span>Growth Belt of West Hyderabad</span>
            </p>
          </div>
          <div className="hero-launch__text">
            <p className="hero-launch__eyebrow">
              <HeroFlourish />
              <span>NEW LAUNCH</span>
              <HeroFlourish flip />
            </p>
            <h1 className="hero-launch__headline">
              Praneeta&rsquo;s <span>Lakshmi Homes</span>
            </h1>
            <span className="hero-launch__rule" aria-hidden="true" />
            <p className="hero-launch__subtitle">Kardanur - Isnapur Radial Road</p>
            <p className="hero-launch__drive">5 mins drive from Exit 2A</p>
          </div>
          <p className="hero-launch__corridor">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21z" />
              <circle cx="12" cy="9.5" r="2.5" />
            </svg>
            <span>Kokapet - Kollur - Velimela - Kardanur - Lakshmi Homes</span>
          </p>
        </Link>
      </HeroSlider>
      {afterHero}
      <section className="section cat">
        <div className="hero-icon-box">
          <img
            src="/images/6ac4da41e6cfc9c997f6729e_svgviewer-output.svg"
            loading="lazy"
            alt=""
            className="hero-icon"
          />
          <img
            src="/images/6ac4da41e6cfc9c997f6729e_svgviewer-output.svg"
            loading="lazy"
            alt=""
            className="hero-icon two"
          />
        </div>
        <div className="w-layout-blockcontainer container w-container">
          <div className="section-title-box center">
            <div className="subtitle-box">
              <div className="subtitle-icon">
                <img
                  src="/images/6ac4a1873c3838069f5e8736_icon.svg"
                  loading="lazy"
                  alt=""
                  className="subtitle-icon-img"
                />
              </div>
              <p className="section-subtitle">Our Portfolio</p>
            </div>
            <h2 className="section-title">Communities Crafted for Hyderabad</h2>
          </div>
          <div className="w-dyn-list">
            <div role="list" className="portfolio-cat-grid w-dyn-items">
              {PRIMARY_CATEGORIES.map((cat) => (
                <div key={cat.title} role="listitem" className="portfolio-card-item w-dyn-item">
                  <div className="portfolio-cat-card">
                    <Link to={cat.to} className="portfolio-cat-img-box">
                      <span className="portfolio-cat-badge">{cat.tag}</span>
                      <img
                        src={cat.image}
                        loading="lazy"
                        alt={cat.title}
                        className="portfolio-cat-img"
                      />
                      <div className="portfolio-cat-img-overlay" />
                    </Link>
                    <div className="portfolio-cat-content">
                      <div className="portfolio-cat-info">
                        <span className="portfolio-cat-subtitle">{cat.subtitle}</span>
                        <h3 className="portfolio-cat-title">{cat.title}</h3>
                        <div className="portfolio-cat-links">
                          {cat.links.map((l) => (
                            <Link key={l.to} to={l.to} className="portfolio-cat-link">
                              {l.label}
                            </Link>
                          ))}
                        </div>
                      </div>
                      <Link to={cat.to} className="portfolio-cat-action" aria-label={`Explore ${cat.title}`}>
                        <svg className="portfolio-cat-arrow-svg" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M2.5 11.5L11.5 2.5M11.5 2.5H4.5M11.5 2.5V9.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
