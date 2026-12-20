import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import Field from '../components/Field';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage, getFieldErrors } from '../services/api';

export default function Login() {
  const { user, login } = useAuth();
  const showToast = useToast();
  const from = useLocation().state?.from?.pathname || '/';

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
    <form className="panel stack auth-form" onSubmit={handleSubmit} noValidate>
      <h1>Log in</h1>
      {formError && <p className="alert" role="alert">{formError}</p>}
      <Field label="Email" error={errors.email}>
        <input type="email" name="email" autoComplete="email" value={form.email} onChange={handleChange} />
      </Field>
      <Field label="Password" error={errors.password}>
        <input type="password" name="password" autoComplete="current-password" value={form.password} onChange={handleChange} />
      </Field>
      <button className="btn btn-primary" disabled={busy}>
        {busy ? 'Logging in…' : 'Log in'}
      </button>
      <p className="muted">
        No account? <Link to="/register">Register</Link>
      </p>
    </form>
  );
}
