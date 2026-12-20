import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Icon } from './ui';

const navClass = ({ isActive }) =>
  `inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded ${
    isActive
      ? 'bg-light-surface-container-highest text-light-on-surface'
      : 'text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface'
  } font-label text-label-lg transition-colors duration-state-change`;

const ROLES = [
  ['member', 'person', 'Member'],
  ['admin', 'verified_user', 'Admin'],
];

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="bg-light-surface-container-low">
      <div className="max-w-[1200px] mx-auto px-gutter-md md:px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-md md:gap-gutter-xl min-w-0">
          <Link to="/" className="flex items-center gap-gutter-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent rounded">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" rx="2" fill="#323235" />
              <rect x="6" y="7" width="7" height="3" fill="#FCF8F9" />
              <rect x="6" y="13" width="12" height="4" fill="#1E40AF" />
            </svg>
            <span className="font-headline text-title-md text-light-on-surface">DecisionLog</span>
          </Link>

          {user && (
            <nav aria-label="Primary" className="flex items-center gap-gutter-sm">
              <NavLink to="/" end className={navClass}>
                <Icon name="list_alt" className="text-[18px]" />
                <span>Decisions</span>
              </NavLink>
              <NavLink to="/decisions/new" className={navClass}>
                <Icon name="edit_note" className="text-[18px]" />
                <span>New</span>
              </NavLink>
              <NavLink to="/timeline" className={navClass}>
                <Icon name="timeline" className="text-[18px]" />
                <span>Timeline</span>
              </NavLink>
            </nav>
          )}
        </div>

        {user && (
          <div className="flex items-center gap-gutter-md">
            <span className="hidden sm:inline font-mono text-mono-sm text-light-on-surface-variant">{user.name}</span>
            {/* Shows the real role. The server decides it, so it cannot be switched here. */}
            <div className="inline-flex p-gutter-xs bg-light-surface-container rounded" role="group" aria-label="Your role">
              {ROLES.map(([role, icon, label]) => (
                <span
                  key={role}
                  aria-current={user.role === role || undefined}
                  className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-sm ${
                    user.role === role ? 'bg-light-surface-container-lowest text-light-on-surface' : 'text-light-on-surface-variant'
                  } font-label text-label-sm`}
                >
                  <Icon name={icon} className="text-[14px]" />
                  <span>{label}</span>
                </span>
              ))}
            </div>
            <button type="button" onClick={logout} aria-label="Log out" title="Log out" className="inline-flex items-center justify-center w-8 h-8 bg-light-surface-container text-light-on-surface rounded hover:bg-light-surface-container-highest transition-colors duration-state-change">
              <Icon name="logout" className="text-[18px]" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
