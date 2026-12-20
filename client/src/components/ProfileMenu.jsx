import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Icon } from './ui';

const ROLES = { admin: ['verified_user', 'Admin'], member: ['person', 'Member'] };

const initials = (name) => {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return (words[0][0] + last).toUpperCase();
};

export default function ProfileMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const button = useRef(null);
  const { pathname } = useLocation();
  const [icon, role] = ROLES[user.role];

  useEffect(() => setOpen(false), [pathname]);

  // While open: close on a click or focus outside, or on Escape
  useEffect(() => {
    if (!open) return;
    const outside = (e) => !box.current.contains(e.target) && setOpen(false);
    const escape = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={`Account: ${user.name}, ${role}`}
        className="inline-flex items-center gap-gutter-sm p-gutter-xs bg-light-surface-container rounded hover:bg-light-surface-container-highest transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-light-inverse-surface text-light-inverse-on-surface font-label text-label-sm" aria-hidden="true">
          {initials(user.name)}
        </span>
        <span className="hidden sm:inline font-label text-label-lg text-light-on-surface">{user.name}</span>
        <span className="hidden sm:inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-light-on-surface-variant">
          <Icon name={icon} className="text-[14px]" />
          {role}
        </span>
        <Icon name={open ? 'expand_less' : 'expand_more'} className="hidden sm:inline-block text-[18px] text-light-on-surface-variant" />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-gutter-xs z-10 w-64 max-w-[calc(100vw-32px)] p-gutter-md bg-light-surface-container-high rounded flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs break-words">
            <span className="font-title text-title-md text-light-on-surface">{user.name}</span>
            <span className="font-body text-body-md text-light-on-surface-variant">{user.email}</span>
            <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-light-on-surface-variant">
              <Icon name={icon} className="text-[14px]" />
              {role}
            </span>
          </div>
          <button type="button" onClick={logout} className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-surface-container-lowest text-light-on-surface rounded font-label text-label-lg hover:bg-light-surface-container transition-colors duration-state-change">
            <Icon name="logout" className="text-[18px]" />
            <span>Log out</span>
          </button>
        </div>
      )}
    </div>
  );
}
