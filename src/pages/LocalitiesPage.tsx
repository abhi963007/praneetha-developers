import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { PageBannerSection } from '../components/PageBannerSection';
import { useWebflowPage } from '../hooks/useWebflowPage';
import { LOCALITY_FAQS, NEARBY_AREAS, PROJECT_AREAS } from '../seo/localities';
import { PAGE_META } from '../types/site';
import './legal-page.css';
import './localities-page.css';

export function LocalitiesPage() {
  const wfPage = PAGE_META.about.wfPage;
  useWebflowPage(wfPage);

  return (
    <>
      <Navbar />
      <PageBannerSection
        title="Villas in West Hyderabad"
        subtitle="Gated villa communities in Kardanur, Mokila, Shankarpally and Kondakal."
        image="/images/hero-properties.webp"
      />
      <section className="legal-page-section">
        <div className="legal-container">
          <div className="legal-intro-card">
            <span className="legal-intro-eyebrow">Location Guide</span>
            <h2 className="legal-intro-heading">Praneeta Villa Projects by Location</h2>
            <p className="legal-intro-text">
              Praneeta Developers builds gated villa communities and apartments on the west side of Hyderabad. Here is
              where each project is.
            </p>
          </div>

          <div className="loc-grid">
            {PROJECT_AREAS.map((p) => (
              <article key={p.area} className="legal-clause-card loc-card">
                <h3 className="legal-clause-title">Villas in {p.area}</h3>
                <p className="legal-clause-body">{p.text}</p>
                <Link to={p.to} className="loc-link">
                  {p.link} →
                </Link>
              </article>
            ))}
          </div>

          <div className="legal-intro-card">
            <h2 className="legal-intro-heading">Searching for Villas in Nearby Areas?</h2>
            <p className="legal-intro-text">
              If you are looking for villas in any of these West Hyderabad areas, compare our communities in Kardanur,
              Mokila and Shankarpally too.
            </p>
            <ul className="loc-areas">
              {NEARBY_AREAS.map((area) => (
                <li key={area}>Villas near {area}</li>
              ))}
            </ul>
          </div>

          <div className="legal-intro-card">
            <h2 className="legal-intro-heading">Common Questions</h2>
          </div>
          <div className="legal-clauses">
            {LOCALITY_FAQS.map((f) => (
              <article key={f.q} className="legal-clause-card loc-card">
                <h3 className="legal-clause-title">{f.q}</h3>
                <p className="legal-clause-body">{f.a}</p>
              </article>
            ))}
          </div>

          <div className="legal-contact-card">
            <div>
              <span className="legal-contact-kicker">Site Visits</span>
              <h3 className="legal-contact-title">See the villas in person</h3>
              <p className="legal-contact-meta">
                Call <a href="tel:+916293222333">+91 6293 222 333</a> or send an enquiry.
              </p>
            </div>
            <Link to="/contact-us" className="legal-contact-btn">
              <span>Book a Site Visit</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>
      <Footer variant="base" wfPageId={wfPage} />
    </>
  );
}
