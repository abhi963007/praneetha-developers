import { useRef } from 'react';

/**
 * Quiet spam check for the site's forms: a field people never see, and how long the form was open.
 * Usage: render `trapField` inside the form and send `check()` with it.
 */
export function useFormCheck() {
  const opened = useRef(Date.now());
  const trap = useRef<HTMLInputElement>(null);

  const trapField = (
    <input
      ref={trap}
      type="text"
      name="ref_code_2"
      tabIndex={-1}
      autoComplete="off"
      aria-hidden="true"
      data-1p-ignore=""
      data-lpignore="true"
      style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }}
    />
  );
  const check = () => ({
    seconds: Math.round((Date.now() - opened.current) / 1000),
    trap: trap.current?.value || '',
  });
  return { trapField, check };
}
