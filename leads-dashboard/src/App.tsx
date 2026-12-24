import { useCallback, useState } from 'react';
import { Dashboard } from './Dashboard';
import { SetPasscode, SignIn } from './SignIn';

type Screen = 'dashboard' | 'sign-in' | 'set-passcode';

/** The one-time setup link is /#<key>. The key leaves the address bar as soon as it is read. */
function takeSetupKey() {
  const key = decodeURIComponent(window.location.hash.slice(1));
  if (key) window.history.replaceState(null, '', window.location.pathname);
  try {
    localStorage.removeItem('praneeta-dashboard-key'); // Saved by the old private link.
  } catch {
    // Storage blocked: nothing was saved either.
  }
  return key;
}
const firstKey = takeSetupKey();

export function App() {
  const [setupKey, setSetupKey] = useState(firstKey);
  const [screen, setScreen] = useState<Screen>(firstKey ? 'set-passcode' : 'dashboard');
  const toSignIn = useCallback(() => setScreen('sign-in'), []);

  const open = () => {
    setSetupKey('');
    setScreen('dashboard');
  };

  if (screen === 'sign-in') return <SignIn onDone={open} />;
  if (screen === 'set-passcode') return <SetPasscode setupKey={setupKey} onDone={open} onCancel={open} />;
  return <Dashboard onSignedOut={toSignIn} onChangePasscode={() => setScreen('set-passcode')} />;
}
