import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import Field from '../components/Field';
import TestSignIn from '../components/TestSignIn';
import { BTN_PRIMARY, INPUT, PANEL } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useSignupOpen from '../hooks/useSignupOpen';
import { getErrorMessage, getFieldErrors } from '../services/api';

export default function Login() {
  const { user, login } = useAuth();
  const showToast = useToast();
  const signupOpen = useSignupOpen();
  // The whole location, so filters such as ?tag=database are kept
  const from = useLocation().state?.from || '/';

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  // Once user is set (or if already logged in) leave this page
  if (user) return <Navigate to={from} replace />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault(); // stop the browser reloading the page
    const found = {};
    if (!form.email.trim()) found.email = 'Email is required';
    if (!form.password) found.password = 'Password is required';
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      await login(form.email, form.password);
      showToast('Logged in');
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={`${PANEL} w-full max-w-[420px] mx-auto`} onSubmit={handleSubmit} noValidate>
      <h1 className="font-display text-headline-lg text-light-on-surface">Log in</h1>
      {formError && <p className="font-mono text-mono-sm bg-light-error-container text-light-on-error-container px-gutter-sm py-gutter-xs rounded-sm" role="alert">{formError}</p>}
      <Field label="Email" error={errors.email}>
        <input className={INPUT} type="email" name="email" autoComplete="email" value={form.email} onChange={handleChange} />
      </Field>
      <Field label="Password" error={errors.password}>
        <input className={INPUT} type="password" name="password" autoComplete="current-password" value={form.password} onChange={handleChange} />
      </Field>
      <button className={`${BTN_PRIMARY} font-label text-label-lg`} disabled={busy}>
        {busy ? 'Logging in…' : 'Log in'}
      </button>
      <p className="font-body text-body-md text-light-on-surface-variant">
        {signupOpen === false ? (
          'Need an account? Ask an admin.'
        ) : (
          <>No account? <Link className="text-accent" to="/register">Register</Link></>
        )}
      </p>
      <TestSignIn onError={(error) => setFormError(error && getErrorMessage(error))} />
    </form>
  );
}
