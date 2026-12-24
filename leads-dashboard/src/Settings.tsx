import { useCallback, useEffect, useState } from 'react';
import { ChangePasscode } from './SignIn';
import { getAccount, signOutOthers, type Account } from './auth';
import { formatDate, formatTime } from './data';

export function Settings({ onNotice, onSignOut }: { onNotice: (text: string) => void; onSignOut: () => void }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    getAccount().then(
      (a) => {
        setAccount(a);
        setFailed(false);
      },
      () => setFailed(true)
    );
  }, []);
  useEffect(load, [load]);

  const others = account ? account.devices - 1 : 0;

  return (
    <div className="settings">
      <section className="card">
        <h2>Change passcode</h2>
        <p>
          {account && `Last changed ${formatDate(account.passcodeChangedAt)}, ${formatTime(account.passcodeChangedAt)}. `}
          Every other device is signed out when you change it.
        </p>
        <ChangePasscode
          onDone={() => {
            onNotice('Passcode changed. Other devices were signed out.');
            load();
          }}
        />
      </section>

      <section className="card">
        <h2>Signed-in devices</h2>
        <p>
          {failed
            ? 'This could not be loaded. Check your connection.'
            : !account
              ? 'Loading…'
              : others === 0
                ? 'Only this device is signed in.'
                : `This device and ${others} ${others === 1 ? 'other' : 'others'} are signed in.`}{' '}
          Devices are signed out by themselves after 12 hours.
        </p>
        <div className="actions">
          <button
            type="button"
            className="btn"
            disabled={others < 1}
            onClick={() =>
              signOutOthers().then(
                () => {
                  onNotice('Other devices were signed out.');
                  load();
                },
                () => onNotice('That did not work. Try again.')
              )
            }
          >
            Sign out other devices
          </button>
          <button type="button" className="btn" onClick={onSignOut}>
            Log out here
          </button>
        </div>
      </section>
    </div>
  );
}
