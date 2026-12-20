import { useId, useState } from 'react';
import { Icon } from '../ui';

// The look of the DigitalTWIN AI sign-in form: paper-coloured fields, a teal action and a quiet focus ring
export const AUTH_LABEL = 'mb-2 block text-sm font-semibold text-twin-ink1';
const INPUT =
  'w-full rounded-lg border border-twin-line bg-twin-paper px-3.5 py-2.5 text-sm text-twin-ink placeholder:text-twin-ink4 focus:border-twin-ring focus:outline-none focus:ring-2 focus:ring-twin-ring/20';
const INPUT_ERROR = '!border-twin-dangerring focus:!border-twin-dangerring focus:!ring-twin-dangerring/20';
const ERROR = 'mt-1.5 text-xs text-twin-danger';

export const AUTH_LINK = 'font-semibold text-twin-teal hover:underline';

const message = (id, error) =>
  error && (
    <p id={id} role="alert" className={ERROR}>
      {error}
    </p>
  );

// A label, a text field and the message under it
export function AuthField({ label, error, id, className = '', ...props }) {
  const generated = useId();
  const fieldId = id ?? generated;
  const errorId = `${fieldId}-error`;
  return (
    <div>
      <label htmlFor={fieldId} className={AUTH_LABEL}>
        {label}
      </label>
      <input
        id={fieldId}
        className={`${INPUT} ${error ? INPUT_ERROR : ''} ${className}`}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        {...props}
      />
      {message(errorId, error)}
    </div>
  );
}

// The same, for a password: an eye button shows or hides what was typed
export function PasswordField({ label, error, id, className = '', ...props }) {
  const generated = useId();
  const fieldId = id ?? generated;
  const errorId = `${fieldId}-error`;
  const [shown, setShown] = useState(false);
  return (
    <div>
      <label htmlFor={fieldId} className={AUTH_LABEL}>
        {label}
      </label>
      <div className="relative">
        <input
          id={fieldId}
          type={shown ? 'text' : 'password'}
          className={`${INPUT} pr-11 ${error ? INPUT_ERROR : ''} ${className}`}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShown(!shown)}
          aria-label={shown ? 'Hide password' : 'Show password'}
          aria-pressed={shown}
          title={shown ? 'Hide password' : 'Show password'}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center rounded-md p-2 text-twin-ink4 hover:bg-twin-fill hover:text-twin-ink2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-twin-ring"
        >
          <Icon name={shown ? 'visibility_off' : 'visibility'} className="text-[18px]" />
        </button>
      </div>
      {message(errorId, error)}
    </div>
  );
}

export function AuthButton({ className = '', children, ...props }) {
  return (
    <button
      className={`inline-flex w-full items-center justify-center gap-2 rounded-lg bg-twin-teal px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-twin-tealdark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-twin-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

// An error that belongs to the whole form, such as "Invalid email or password"
export function AuthFormError({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-lg border border-twin-dangerring/30 bg-twin-danger/5 px-3 py-2 text-sm text-twin-danger">
      {children}
    </p>
  );
}
