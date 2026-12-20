import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { AUTH_LINK, AuthButton, AuthField, AuthFormError, PasswordField } from '../components/auth/AuthControls';
import AuthLayout from '../components/auth/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useSignupOpen from '../hooks/useSignupOpen';
import { getErrorMessage, getFieldErrors } from '../services/api';
import { collect, validateEmail } from '../utils/validation';

// Only the email is remembered, never the password: anything stored in the browser can be read
// by a script on the page, so a saved password would be a reusable key for whoever got it.
const REMEMBER_KEY = 'decisionlog_remember_email';
const savedEmail = () => {
  try {
    return localStorage.getItem(REMEMBER_KEY) || '';
  } catch {
    return '';
  }
};

export default function Login() {
  const { user, login } = useAuth();
  const showToast = useToast();
  const signupOpen = useSignupOpen();
  // The whole location, so filters such as ?tag=database are kept
  const from = useLocation().state?.from || '/';

  const [form, setForm] = useState(() => ({ email: savedEmail(), password: '' }));
  const [remember, setRemember] = useState(() => Boolean(savedEmail()));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  // Once user is set (or if already logged in) leave this page
  if (user) return <Navigate to={from} replace />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault(); // stop the browser reloading the page
    const found = collect({
      email: validateEmail(form.email),
      password: form.password ? '' : 'Password is required',
    });
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      if (remember) localStorage.setItem(REMEMBER_KEY, form.email.trim());
      else localStorage.removeItem(REMEMBER_KEY);
      await login(form.email.trim(), form.password);
      showToast('Logged in');
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Login to continue"
      panelTitle="Every decision, on the record."
      panelText="DecisionLog keeps the reasons behind your team's choices, so the next person does not have to guess."
      footer={
        signupOpen === false ? (
          'Need an account? Ask an admin.'
        ) : (
          <>
            Don't have an account? <Link className={AUTH_LINK} to="/register">Sign Up</Link>
          </>
        )
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <AuthFormError>{formError}</AuthFormError>
        <AuthField
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="Enter Email"
          maxLength={254}
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          placeholder="Enter Password"
          maxLength={200}
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />

        <div className="flex items-center justify-between text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-twin-ink3">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 cursor-pointer rounded border-twin-line text-twin-teal focus:ring-twin-ring"
            />
            Remember Me
          </label>
          <Link to="/forgot-password" className="inline-flex min-h-[44px] items-center font-medium text-twin-teal hover:underline">
            Forgot Password?
          </Link>
        </div>

        <AuthButton type="submit" disabled={busy}>
          {busy ? 'Logging in…' : 'Login'}
        </AuthButton>
      </form>
    </AuthLayout>
  );
}
