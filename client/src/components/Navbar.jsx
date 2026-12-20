import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Icon } from './ui';
import LogoMark from './LogoMark';
import ProfileMenu from './ProfileMenu';

const navClass = ({ isActive }) =>
  `inline-flex items-center gap-gutter-xs px-gutter-sm md:px-gutter-md py-gutter-xs justify-center rounded ${
    isActive
      ? 'bg-light-surface-container-highest text-light-on-surface'
      : 'text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface'
  } font-label text-label-lg transition-colors duration-state-change`;

export default function Navbar() {
  const { user } = useAuth();

  return (
    <header className="bg-light-surface-container-low">
      <div className="max-w-[1200px] mx-auto px-gutter-md md:px-page-margin py-gutter-md flex flex-wrap items-center gap-gutter-md">
          <Link to="/" className="flex items-center gap-gutter-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent rounded">
            <LogoMark />
            <span className="font-headline text-title-md text-light-on-surface">DecisionLog</span>
          </Link>

          {user && (
            <nav aria-label="Primary" className="order-3 w-full grid grid-cols-3 gap-gutter-sm md:order-2 md:w-auto md:flex md:items-center md:ml-gutter-md">
              <NavLink to="/" end className={navClass}>
                <Icon name="list_alt" className="max-[359px]:!hidden text-[18px]" />
                <span>Decisions</span>
              </NavLink>
              <NavLink to="/decisions/new" className={navClass}>
                <Icon name="edit_note" className="max-[359px]:!hidden text-[18px]" />
                <span>New</span>
              </NavLink>
              <NavLink to="/timeline" className={navClass}>
                <Icon name="timeline" className="max-[359px]:!hidden text-[18px]" />
                <span>Timeline</span>
              </NavLink>
            </nav>
          )}

        {/* Beside the logo on phones, at the far end on wider screens */}
        {user && (
          <div className="order-2 ml-auto md:order-3">
            <ProfileMenu />
          </div>
        )}
      </div>
    </header>
  );
}
