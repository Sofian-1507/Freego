import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AUTH_LINK, AuthButton, AuthField, AuthFormError } from '../components/auth/AuthControls';
import AuthLayout from '../components/auth/AuthLayout';
import { getErrorMessage } from '../services/api';
import { requestPasswordReset } from '../services/auth';
import { validateEmail } from '../utils/validation';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = validateEmail(email);
    setError(problem);
    setFormError('');
    if (problem) return;

    setBusy(true);
    try {
      await requestPasswordReset(email.trim());
      setSent(true); // the same screen whether or not the email has an account
    } catch (err) {
      setFormError(getErrorMessage(err)); // e.g. too many requests
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot Password"
      subtitle={sent ? 'Check your email' : 'Enter your email to receive a reset link.'}
      panelTitle="Get back into your account."
      panelText="Enter the email on your account and we will send you a link to choose a new password."
      footer={
        <Link to="/login" className={AUTH_LINK}>
          Back to Login
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-3 text-sm text-twin-ink2" role="status">
          <p>
            If <strong className="text-twin-ink">{email.trim()}</strong> has an account, a reset link is on its way. It works once and expires in 60 minutes.
          </p>
          <p>Nothing there after a few minutes? Check the spam folder, or try again.</p>
          <button type="button" onClick={() => setSent(false)} className={AUTH_LINK}>
            Use a different email
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <AuthFormError>{formError}</AuthFormError>
          <AuthField
            label="Email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="Enter Email"
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error}
          />
          <AuthButton type="submit" disabled={busy}>
            {busy ? 'Sending…' : 'Send Reset Link'}
          </AuthButton>
        </form>
      )}
    </AuthLayout>
  );
}
