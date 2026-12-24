export const WRONG = 'That passcode is not correct.';

const PROBLEMS: Record<string, string> = {
  wrong: WRONG,
  locked: 'Too many wrong tries. Wait 15 minutes, then try again.',
  weak: 'Use at least 8 characters.',
  'not-set': 'No passcode has been set yet. Open the setup link first.',
  'not-configured': 'The database settings are missing in Vercel.',
};

/** Resolves to nothing on success, or to the message to show. */
async function send(path: string, body: object): Promise<string | undefined> {
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.ok) return undefined;
    const { error } = await res.json().catch(() => ({ error: '' }));
    return PROBLEMS[error] || 'The dashboard could not be reached. Try again in a moment.';
  } catch {
    return 'No connection. Check your internet and try again.';
  }
}

export const signIn = (passcode: string) => send('/api/session', { passcode });
export const setPasscode = (current: string, next: string) => send('/api/passcode', { current, next });
export const signOut = () => fetch('/api/session', { method: 'DELETE' });

export interface Account {
  passcodeChangedAt: string;
  devices: number;
}

export async function getAccount(): Promise<Account> {
  const res = await fetch('/api/account');
  if (!res.ok) throw new Error('failed');
  return res.json();
}

export async function signOutOthers() {
  const res = await fetch('/api/account', { method: 'DELETE' });
  if (!res.ok) throw new Error('failed');
}
