import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Field from '../components/Field';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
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

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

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
    <form className="panel stack auth-form" onSubmit={handleSubmit} noValidate>
      <h1>Create account</h1>
      {formError && <p className="alert" role="alert">{formError}</p>}
      <Field label="Name" error={errors.name}>
        <input name="name" autoComplete="name" value={form.name} onChange={handleChange} />
      </Field>
      <Field label="Email" error={errors.email}>
        <input type="email" name="email" autoComplete="email" value={form.email} onChange={handleChange} />
      </Field>
      <Field label="Password (8 characters or more)" error={errors.password}>
        <input type="password" name="password" autoComplete="new-password" value={form.password} onChange={handleChange} />
      </Field>
      <button className="btn btn-primary" disabled={busy}>
        {busy ? 'Creating…' : 'Register'}
      </button>
      <p className="muted">
        Have an account? <Link to="/login">Log in</Link>
      </p>
    </form>
  );
}
