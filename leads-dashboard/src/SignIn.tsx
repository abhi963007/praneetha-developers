import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { WRONG, setPasscode, signIn } from './auth';

const MIN_LENGTH = 8;

interface FieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: 'current-password' | 'new-password';
  hint?: string;
  invalid?: boolean;
  autoFocus?: boolean;
}

function PasscodeField({ label, value, onChange, autoComplete, hint, invalid, autoFocus }: FieldProps) {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <div className="field">
        <input
          id={id}
          type={shown ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          aria-invalid={invalid || undefined}
          aria-describedby={hint ? `${id}-hint` : undefined}
          maxLength={64}
          required
        />
        <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? 'Hide passcode' : 'Show passcode'}>
          {shown ? 'Hide' : 'Show'}
        </button>
      </div>
      {hint && (
        <p className="hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
    </>
  );
}

function Shell({ title, intro, children, onSubmit }: { title: string; intro: string; children: ReactNode; onSubmit: () => void }) {
  return (
    <main className="sign-in">
      <div className="sign-in-box">
        <img src="/praneeta-logo-white-text.png" alt="Praneeta Developers" width="180" />
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          {/* Lets password managers save the passcode under a name. */}
          <input type="text" name="username" value="praneeta-leads" autoComplete="username" readOnly hidden />
          <h1>{title}</h1>
          <p>{intro}</p>
          {children}
        </form>
      </div>
    </main>
  );
}

export function SignIn({ onDone }: { onDone: () => void }) {
  const [passcode, setValue] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    const failed = await signIn(passcode);
    setBusy(false);
    if (!failed) return onDone();
    setProblem(failed);
    setValue('');
  };

  return (
    <Shell title="Leads dashboard" intro="Enter the passcode to see the leads." onSubmit={() => void submit()}>
      <PasscodeField label="Passcode" value={passcode} onChange={setValue} autoComplete="current-password" invalid={Boolean(problem)} autoFocus />
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
      <button type="submit" className="btn solid submit" disabled={busy || !passcode}>
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
    </Shell>
  );
}

/** First-time setup, with the key from the setup link. */
export function SetPasscode({ setupKey, onDone, onCancel }: { setupKey: string; onDone: () => void; onCancel: () => void }) {
  const form = usePasscodeForm(setupKey, onDone);
  return (
    <Shell title="Set your passcode" intro="You will use this passcode to open the leads dashboard from now on." onSubmit={form.submit}>
      {form.fields}
      <button type="button" className="link back" onClick={onCancel}>
        I already have a passcode
      </button>
    </Shell>
  );
}

/** The change form on the settings page. */
export function ChangePasscode({ onDone }: { onDone: () => void }) {
  const form = usePasscodeForm('', onDone);
  return (
    <form
      className="passcode-form"
      onSubmit={(e) => {
        e.preventDefault();
        form.submit();
      }}
    >
      <input type="text" name="username" value="praneeta-leads" autoComplete="username" readOnly hidden />
      {form.fields}
    </form>
  );
}

function usePasscodeForm(setupKey: string, onDone: () => void) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (next.length < MIN_LENGTH) return setProblem(`Use at least ${MIN_LENGTH} characters.`);
    if (next !== again) return setProblem('The two new passcodes do not match.');
    setBusy(true);
    const failed = await setPasscode(setupKey || current, next);
    setBusy(false);
    if (failed) {
      const used = setupKey && failed === WRONG;
      return setProblem(used ? 'This setup link has already been used. Sign in with your passcode.' : failed);
    }
    setProblem('');
    setCurrent('');
    setNext('');
    setAgain('');
    onDone();
  };

  const fields = (
    <>
      {!setupKey && <PasscodeField label="Current passcode" value={current} onChange={setCurrent} autoComplete="current-password" />}
      <PasscodeField
        label="New passcode"
        value={next}
        onChange={setNext}
        autoComplete="new-password"
        hint="At least 8 characters. Mix words and numbers, and avoid phone numbers or the company name."
        autoFocus={Boolean(setupKey)}
      />
      <PasscodeField label="New passcode again" value={again} onChange={setAgain} autoComplete="new-password" />
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
      <button type="submit" className="btn solid submit" disabled={busy || !next || !again || (!setupKey && !current)}>
        {busy ? 'Saving…' : 'Save passcode'}
      </button>
    </>
  );
  return { fields, submit: () => void save() };
}
