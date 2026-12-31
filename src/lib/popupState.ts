const STORE_KEY = 'praneeta-popup';

interface PopupState {
  /** Seconds the site has been on screen during this visit. */
  seconds: number;
  /** Shown already, or a form was sent, so it must not open. */
  done: boolean;
}

let state: PopupState = { seconds: 0, done: false };

export function readPopupState(): PopupState {
  try {
    state = { ...state, ...JSON.parse(sessionStorage.getItem(STORE_KEY) || '{}') };
  } catch {
    // Private browsing: the in-memory copy still covers this visit.
  }
  return state;
}

export function savePopupState(change: Partial<PopupState>) {
  state = { ...state, ...change };
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    // Same as above.
  }
}
