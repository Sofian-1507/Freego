import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Icon } from './ui';

// Development only. The values come from client/.env.local, which is not committed.
// In a production build DEV is false, so the values are left out of the bundle.
const ACCOUNTS = import.meta.env.DEV
  ? [
      ['admin', 'verified_user', import.meta.env.VITE_TEST_ADMIN_EMAIL, import.meta.env.VITE_TEST_ADMIN_PASSWORD],
      ['member', 'person', import.meta.env.VITE_TEST_MEMBER_EMAIL, import.meta.env.VITE_TEST_MEMBER_PASSWORD],
    ].filter(([, , email, password]) => email && password)
  : [];

export default function TestSignIn({ onError }) {
  const { login } = useAuth();
  const showToast = useToast();
  const [busy, setBusy] = useState(false);

  if (ACCOUNTS.length === 0) return null;

  const signIn = async (email, password) => {
    setBusy(true);
    onError('');
    try {
      await login(email, password);
      showToast('Logged in');
    } catch (error) {
      onError(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-sm">
      <span className="font-mono text-mono-sm text-light-on-surface-variant uppercase">Test accounts</span>
      {ACCOUNTS.map(([role, icon, email, password]) => (
        <button key={role} type="button" disabled={busy} onClick={() => signIn(email, password)} className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm bg-light-surface-container-highest text-light-on-surface rounded font-label text-label-lg hover:bg-light-surface-dim transition-colors duration-state-change disabled:opacity-50">
          <Icon name={icon} className="text-[18px]" />
          <span>Sign in as {role}</span>
        </button>
      ))}
    </div>
  );
}
