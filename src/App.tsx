import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LeadPopup } from './components/LeadPopup';
import { LeadSourceTracker } from './lib/leadSource';
import { AboutPage } from './pages/AboutPage';
import { BecomePartnerPage } from './pages/BecomePartnerPage';
import { ContactPage } from './pages/ContactPage';
import { GalleryPage } from './pages/GalleryPage';
import { HomePage } from './pages/HomePage';
import { InsightsPage } from './pages/InsightsPage';
import { LocalitiesPage } from './pages/LocalitiesPage';
import { DisclaimerPage, PrivacyPolicyPage } from './pages/LegalPage';
import { PropertiesPage } from './pages/PropertiesPage';
import { applyHead } from './seo/head';
import { getSeo } from './seo/meta';

/** Keeps the title, description and structured data right when moving between pages. */
function SeoHead() {
  const { pathname } = useLocation();
  useEffect(() => applyHead(getSeo(pathname)), [pathname]);
  return null;
}

export function AppRoutes() {
  return (
    <>
      <SeoHead />
      <LeadSourceTracker />
      <LeadPopup />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/about-us" element={<AboutPage />} />
        <Route path="/advisers/:slug" element={<AboutPage />} />
        <Route path="/properties" element={<PropertiesPage />} />
        <Route path="/category/:slug" element={<PropertiesPage />} />
        <Route path="/property/:slug" element={<PropertiesPage />} />
        <Route path="/villas-in-west-hyderabad" element={<LocalitiesPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/become-a-partner" element={<BecomePartnerPage />} />
        <Route path="/partner" element={<BecomePartnerPage />} />
        <Route path="/channel-partner" element={<BecomePartnerPage />} />
        <Route path="/blogs" element={<InsightsPage />} />
        <Route path="/blogs/:slug" element={<InsightsPage />} />
        <Route path="/insights" element={<InsightsPage />} />
        <Route path="/insights/:slug" element={<InsightsPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/contact-us" element={<ContactPage />} />
        <Route path="/disclaimer" element={<DisclaimerPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/licenses" element={<HomePage />} />
        <Route path="/changelog" element={<HomePage />} />
        <Route path="/style-guide" element={<HomePage />} />
        <Route path="/instructions" element={<HomePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
