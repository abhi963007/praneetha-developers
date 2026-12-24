import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const STORE_KEY = 'praneeta-lead-source';

interface Visit {
  landingPage: string;
  referrer: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  current: string;
  previous: string;
}

let visit: Visit | null = null;

function load(): Visit | null {
  if (visit) return visit;
  try {
    visit = JSON.parse(sessionStorage.getItem(STORE_KEY) || 'null') as Visit | null;
  } catch {
    visit = null;
  }
  return visit;
}

function trackPage(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/';
  const known = load();
  if (known?.current === path) return;

  if (known) {
    visit = { ...known, previous: known.current, current: path };
  } else {
    const query = new URLSearchParams(window.location.search);
    const external = document.referrer && !document.referrer.startsWith(window.location.origin);
    visit = {
      landingPage: path,
      referrer: external ? document.referrer : '',
      utmSource: query.get('utm_source') || '',
      utmMedium: query.get('utm_medium') || '',
      utmCampaign: query.get('utm_campaign') || '',
      current: path,
      previous: '',
    };
  }
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(visit));
  } catch {
    // Private browsing: the in-memory copy still covers this visit.
  }
}

/** Remembers the visitor's path through the site, for this browser tab only. */
export function LeadSourceTracker() {
  const { pathname } = useLocation();
  useEffect(() => trackPage(pathname), [pathname]);
  return null;
}

/**
 * Sent with every form. For a form that has its own page (Contact, Partner), the useful answer to
 * "where did this lead come from" is the page they were on before it.
 */
export function getLeadSource(formHasOwnPage: boolean) {
  const v = load();
  const formPage = v?.current || window.location.pathname;
  return {
    formPage,
    sourcePage: (formHasOwnPage && v?.previous) || formPage,
    landingPage: v?.landingPage || formPage,
    referrer: v?.referrer || '',
    utmSource: v?.utmSource || '',
    utmMedium: v?.utmMedium || '',
    utmCampaign: v?.utmCampaign || '',
  };
}
