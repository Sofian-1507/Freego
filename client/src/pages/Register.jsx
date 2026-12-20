import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AUTH_LINK, AuthButton, AuthField, AuthFormError, PasswordField } from '../components/auth/AuthControls';
import AuthLayout from '../components/auth/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useSignupOpen from '../hooks/useSignupOpen';
import { getErrorMessage, getFieldErrors } from '../services/api';
import { collect, validateConfirm, validateEmail, validateName, validatePassword } from '../utils/validation';

export default function Register() {
  const { user, register } = useAuth();
  const showToast = useToast();
  const signupOpen = useSignupOpen();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  // No dead form: when the server has closed sign-up there is nothing to fill in
  if (signupOpen === false) {
    return (
      <AuthLayout
        title="Sign-up is closed"
        subtitle="Ask an admin for an account."
        panelTitle="Every decision, on the record."
        panelText="DecisionLog keeps the reasons behind your team's choices, so the next person does not have to guess."
        footer={
          <>
            Have an account? <Link className={AUTH_LINK} to="/login">Login</Link>
          </>
        }
      />
    );
  }

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = collect({
      name: validateName(form.name),
      email: validateEmail(form.email),
      password: validatePassword(form.password),
      confirm: validateConfirm(form.password, form.confirm),
    });
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.password);
      showToast('Account created');
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error)); // e.g. "Email is already registered"
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Create Account"
      subtitle="Create your new account"
      panelTitle="Start your team's decision record."
      panelText="A name, an email and a password. After that, every choice you make can be written down and found again."
      footer={
        <>
          Already have an account? <Link className={AUTH_LINK} to="/login">Login</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <AuthFormError>{formError}</AuthFormError>
        <AuthField label="Full Name" name="name" autoComplete="name" placeholder="Enter Full Name" maxLength={100} value={form.name} onChange={handleChange} error={errors.name} />
        <AuthField label="Email" type="email" name="email" autoComplete="email" placeholder="Enter Email" maxLength={254} value={form.email} onChange={handleChange} error={errors.email} />
        <PasswordField label="Password (8 characters or more)" name="password" autoComplete="new-password" placeholder="Enter Password" maxLength={72} value={form.password} onChange={handleChange} error={errors.password} />
        <PasswordField label="Confirm Password" name="confirm" autoComplete="new-password" placeholder="Confirm Password" maxLength={72} value={form.confirm} onChange={handleChange} error={errors.confirm} />
        <AuthButton type="submit" disabled={busy}>
          {busy ? 'Creating Account…' : 'Create Account'}
        </AuthButton>
      </form>
    </AuthLayout>
  );
}
