import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="band">
      <div className="container navbar">
        <Link to="/" className="brand">
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" rx="2" fill="#323235" />
            <rect x="6" y="7" width="7" height="3" fill="#FCF8F9" />
            <rect x="6" y="13" width="12" height="4" fill="#1E40AF" />
          </svg>
          DecisionLog
        </Link>

        {user && (
          <>
            {/* NavLink adds the class "active" to the link for the current page */}
            <nav aria-label="Primary" className="row">
              <NavLink to="/" end className="nav-link">
                <Icon name="list_alt" /> Decisions
              </NavLink>
              <NavLink to="/timeline" className="nav-link">
                <Icon name="timeline" /> Timeline
              </NavLink>
              <NavLink to="/decisions/new" className="nav-link">
                <Icon name="edit_note" /> New
              </NavLink>
            </nav>
            <div className="row navbar-user">
              <span className="mono muted">
                {user.name} · {user.role}
              </span>
              <button type="button" className="btn btn-small" onClick={logout}>
                <Icon name="logout" /> Log out
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
