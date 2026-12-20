import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AUTH_LINK, AuthButton, AuthFormError, PasswordField } from '../components/auth/AuthControls';
import AuthLayout from '../components/auth/AuthLayout';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import { resetPassword } from '../services/auth';
import { collect, validateConfirm, validatePassword } from '../utils/validation';

// A real link holds 32 random bytes as 64 hex characters. Anything else can be refused at once.
const LOOKS_RIGHT = /^[a-f0-9]{64}$/;

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();

  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [expired, setExpired] = useState(!LOOKS_RIGHT.test(token));
  const [busy, setBusy] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = collect({
      password: validatePassword(form.password),
      confirm: validateConfirm(form.password, form.confirm),
    });
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      await resetPassword(token, form.password);
      showToast('Password updated. Log in with the new one.');
      navigate('/login', { replace: true }); // not logged in yet: the new password has to be used
    } catch (error) {
      setFormError(getErrorMessage(error));
      if (error.response?.status === 400 && /link/i.test(getErrorMessage(error))) setExpired(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title={expired ? 'Link not valid' : 'Choose a new password'}
      subtitle={expired ? 'This reset link is invalid or has expired.' : 'Pick a password you have not used before.'}
      panelTitle="Almost back in."
      panelText="Choose a new password. The link in your email works once, and every older login is signed out when you change it."
      footer={
        <Link to="/login" className={AUTH_LINK}>
          Back to Login
        </Link>
      }
    >
      {expired ? (
        <p className="text-sm text-twin-ink2">
          Reset links work once and last 60 minutes. <Link to="/forgot-password" className={AUTH_LINK}>Ask for a new one</Link>.
        </p>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <AuthFormError>{formError}</AuthFormError>
          <PasswordField label="New Password (8 characters or more)" name="password" autoComplete="new-password" placeholder="Enter New Password" maxLength={72} value={form.password} onChange={handleChange} error={errors.password} />
          <PasswordField label="Confirm New Password" name="confirm" autoComplete="new-password" placeholder="Confirm New Password" maxLength={72} value={form.confirm} onChange={handleChange} error={errors.confirm} />
          <AuthButton type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Update Password'}
          </AuthButton>
        </form>
      )}
    </AuthLayout>
  );
}
