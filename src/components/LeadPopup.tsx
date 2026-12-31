import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useFormCheck } from '../lib/formCheck';
import { getLeadSource } from '../lib/leadSource';
import { readPopupState, savePopupState } from '../lib/popupState';
import './lead-popup.css';

/** Time the visitor must have the site in front of them before the popup opens. */
const DELAY_SECONDS = 20;
/** These pages are a form already. */
const FORM_PAGES = ['/contact', '/contact-us', '/become-a-partner', '/partner', '/channel-partner'];
const PROJECT = "Praneeta's Lakshmi Homes — near Kardanur (New Launch)";

/** Opens once per visit, after 20 seconds on the site, and not for someone who already sent a form. */
export function LeadPopup() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const blocked = FORM_PAGES.includes(pathname.replace(/\/+$/, ''));

  useEffect(() => {
    if (open || blocked || readPopupState().done) return;
    const tick = window.setInterval(() => {
      const state = readPopupState();
      if (state.done) return window.clearInterval(tick);
      if (document.visibilityState !== 'visible') return;
      const seconds = state.seconds + 1;
      savePopupState({ seconds });
      // Wait while the visitor is typing somewhere else.
      if (seconds < DELAY_SECONDS || document.activeElement?.matches('input, textarea, select')) return;
      savePopupState({ done: true });
      setOpen(true);
    }, 1000);
    return () => window.clearInterval(tick);
  }, [open, blocked]);

  // Following a link out of the popup closes it.
  useEffect(() => setOpen(false), [pathname]);

  return open ? <PopupDialog onClose={() => setOpen(false)} /> : null;
}

function PopupDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { trapField, check } = useFormCheck();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [problem, setProblem] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = overflow;
    };
  }, []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === 'sending') return;
    if (!name.trim()) return setProblem('Please enter your name.');
    if (phone.replace(/\D/g, '').length < 7) return setProblem('Please enter a valid phone number.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setProblem('Please enter a valid email address.');
    if (!consent) return setProblem('Please tick the box so we can contact you.');
    setProblem('');
    setStatus('sending');
    try {
      const res = await fetch('/api/popup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: name,
          phone,
          email,
          interest: PROJECT,
          consent,
          source: getLeadSource(false),
          check: check(),
        }),
      });
      if (!res.ok) throw new Error('Request failed');
      setStatus('sent');
    } catch {
      setStatus('idle');
      setProblem('Could not send your details. Please try again or call +91 6293 222 333.');
    }
  };

  return (
    <dialog
      ref={dialog}
      className="lead-popup"
      aria-labelledby="lead-popup-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
    >
      <div className="lead-popup-card">
        <button type="button" className="lead-popup-close" aria-label="Close" onClick={() => dialog.current?.close()}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M3.5 3.5l9 9m0-9l-9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>

        <div className="lead-popup-visual">
          <img src="/images/projects/lakshmi/showcase-card.webp" alt="Praneeta's Lakshmi Homes villas" />
          <div className="lead-popup-caption">
            <span className="lead-popup-badge">New Launch</span>
            <p className="lead-popup-project">Praneeta&rsquo;s Lakshmi Homes</p>
            <p className="lead-popup-facts">G+1 gated villas · Bang on 100 ft Radial Road · 5 mins from ORR Exit 2A</p>
          </div>
        </div>

        <div className="lead-popup-body">
          {status === 'sent' ? (
            <div className="lead-popup-done" role="status">
              <h2 id="lead-popup-title">Thank you!</h2>
              <p>We have your details. Our team will contact you shortly.</p>
              <button type="button" className="lead-popup-submit" onClick={() => dialog.current?.close()}>
                Continue browsing
              </button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              {trapField}
              <h2 id="lead-popup-title">Plan your site visit</h2>
              <p className="lead-popup-intro">Leave your details and our advisors will call you with project information.</p>

              <input aria-label="Full name" placeholder="Full name" autoComplete="name" maxLength={200} value={name} onChange={(e) => setName(e.target.value)} />
              <input aria-label="Phone number" placeholder="Phone number" type="tel" autoComplete="tel" maxLength={40} value={phone} onChange={(e) => setPhone(e.target.value)} />
              <input aria-label="Email address" placeholder="Email address" type="email" autoComplete="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} />

              <label className="lead-popup-consent">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                <span>
                  I agree to let Praneeta Developers contact me. <Link to="/privacy-policy">Privacy policy</Link>
                </span>
              </label>

              {problem && (
                <p className="lead-popup-problem" role="alert">
                  {problem}
                </p>
              )}

              <button type="submit" className="lead-popup-submit" disabled={status === 'sending'}>
                {status === 'sending' ? 'Sending...' : 'Request a call back'}
              </button>
              <a className="lead-popup-wa" href="https://wa.me/916293222333" target="_blank" rel="noreferrer">
                Or chat with us on WhatsApp
              </a>
            </form>
          )}
        </div>
      </div>
    </dialog>
  );
}
