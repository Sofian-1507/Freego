import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Field from '../components/Field';
import { BTN_PRIMARY, INPUT, PANEL } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useSignupOpen from '../hooks/useSignupOpen';
import { getErrorMessage, getFieldErrors } from '../services/api';

// The same rules as the server, so mistakes show before a request is sent
const validate = ({ name, email, password }) => {
  const errors = {};
  if (!name.trim()) errors.name = 'Name is required';
  else if (name.trim().length > 100) errors.name = 'Name must be at most 100 characters';
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'Enter a valid email';
  if (password.length < 8) errors.password = 'Password must be at least 8 characters';
  return errors;
};

export default function Register() {
  const { user, register } = useAuth();
  const showToast = useToast();
  const signupOpen = useSignupOpen();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  // No dead form: when the server has closed sign-up there is nothing to fill in
  if (signupOpen === false) {
    return (
      <div className={`${PANEL} w-full max-w-[420px] mx-auto`}>
        <h1 className="font-display text-headline-lg text-light-on-surface">Sign-up is closed</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">Ask an admin for an account.</p>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Have an account? <Link className="text-accent" to="/login">Log in</Link>
        </p>
      </div>
    );
  }

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      await register(form.name, form.email, form.password);
      showToast('Account created');
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error)); // e.g. "Email is already registered"
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={`${PANEL} w-full max-w-[420px] mx-auto`} onSubmit={handleSubmit} noValidate>
      <h1 className="font-display text-headline-lg text-light-on-surface">Create account</h1>
      {formError && <p className="font-mono text-mono-sm bg-light-error-container text-light-on-error-container px-gutter-sm py-gutter-xs rounded-sm" role="alert">{formError}</p>}
      <Field label="Name" error={errors.name}>
        <input className={INPUT} name="name" autoComplete="name" value={form.name} onChange={handleChange} />
      </Field>
      <Field label="Email" error={errors.email}>
        <input className={INPUT} type="email" name="email" autoComplete="email" value={form.email} onChange={handleChange} />
      </Field>
      <Field label="Password (8 characters or more)" error={errors.password}>
        <input className={INPUT} type="password" name="password" autoComplete="new-password" value={form.password} onChange={handleChange} />
      </Field>
      <button className={`${BTN_PRIMARY} font-label text-label-lg`} disabled={busy}>
        {busy ? 'Creating…' : 'Register'}
      </button>
      <p className="font-body text-body-md text-light-on-surface-variant">
        Have an account? <Link className="text-accent" to="/login">Log in</Link>
      </p>
    </form>
  );
}
