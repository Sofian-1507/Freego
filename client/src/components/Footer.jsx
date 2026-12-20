import { useEffect, useState } from 'react';
import { useLocation, useMatch } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import useAllDecisions from '../hooks/useAllDecisions';
import { adr } from '../utils/adr';

const TEXT = 'font-mono text-mono-sm text-light-on-surface-variant';

function Summary() {
  const { pathname } = useLocation();
  const detail = useMatch('/decisions/:id');
  const { decisions, ids } = useAllDecisions(pathname);
  // The list page can delete without changing the address, so it announces changes
  const [deleted, setDeleted] = useState(0);
  useEffect(() => {
    const onDelete = () => setDeleted((n) => n + 1);
    window.addEventListener('decisions:deleted', onDelete);
    return () => window.removeEventListener('decisions:deleted', onDelete);
  }, []);
  useEffect(() => setDeleted(0), [decisions]);

  if (!decisions) return null;
  let text = `${decisions.length - deleted} RECORDED DECISIONS`;
  if (pathname === '/decisions/new') text = `DRAFT · ${adr(decisions.length + 1)}`;
  else if (detail) text = ids.get(detail.params.id) ?? '';
  return <span className={`${TEXT} tabular-nums`}>{text}</span>;
}

export default function Footer() {
  const { user } = useAuth();
  const home = useMatch('/');

  return (
    <footer className="bg-light-surface-container-low mt-section">
      <div className="max-w-[1200px] mx-auto px-gutter-md md:px-page-margin py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <span className={TEXT}>{home ? 'DECISIONLOG · PLATFORM ENGINEERING' : 'DECISIONLOG'}</span>
        {user && <Summary />}
      </div>
    </footer>
  );
}
