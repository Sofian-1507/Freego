import { useEffect, useState } from 'react';
import { useLocation, useMatch } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getStats } from '../services/decisions';
import { adr } from '../utils/adr';

const TEXT = 'font-mono text-mono-sm text-light-on-surface-variant';

function Summary() {
  const { pathname } = useLocation();
  const detail = useMatch('/decisions/:id');
  const [stats, setStats] = useState(null);
  const [number, setNumber] = useState(null); // ADR number of the decision being viewed

  // Fetch again on every page change, and when the list page deletes something
  useEffect(() => {
    let ignore = false;
    const load = () =>
      getStats()
        .then((s) => !ignore && setStats(s))
        .catch(() => {}); // the footer is not worth an error message
    load();
    window.addEventListener('decisions:deleted', load);
    return () => {
      ignore = true;
      window.removeEventListener('decisions:deleted', load);
    };
  }, [pathname]);

  // The detail page announces the number of the decision it shows
  useEffect(() => {
    const onNumber = (e) => setNumber(e.detail);
    window.addEventListener('decision:number', onNumber);
    return () => window.removeEventListener('decision:number', onNumber);
  }, []);
  useEffect(() => setNumber(null), [pathname]);

  if (!stats) return null;
  let text = `${stats.total} RECORDED DECISIONS`;
  if (pathname === '/decisions/new') text = `DRAFT · ${adr(stats.nextAdrNumber)}`;
  else if (detail) text = number ?? '';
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
