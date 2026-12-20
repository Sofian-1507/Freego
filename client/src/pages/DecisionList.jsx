import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import { BTN_ICON_DELETE, BTN_ICON_EDIT, Icon, State } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useDebounce from '../hooks/useDebounce';
import { getErrorMessage } from '../services/api';
import { changeStatus, deleteDecision, getStats, listDecisions } from '../services/decisions';
import { adr } from '../utils/adr';
import { formatDate } from '../utils/format';
import { canAccept, canDelete, canModify } from '../utils/permissions';
import { LIMITS } from '../utils/limits';

const FILTERS = [
  ['all', 'apps', 'All'],
  ['proposed', 'radio_button_unchecked', 'Proposed'],
  ['accepted', 'check_circle', 'Accepted'],
  ['rejected', 'cancel', 'Rejected'],
  ['superseded', 'swap_horiz', 'Superseded'],
];

export default function DecisionList() {
  const { user } = useAuth();
  const showToast = useToast();
  // The filters and the page live in the address bar (?q=...&status=...&page=2)
  const [params, setParams] = useSearchParams();
  const search = params.get('q') || '';
  const status = params.get('status') || 'all';
  const page = Number(params.get('page')) || 1;
  const [text, setText] = useState(search); // what is in the box right now
  const typed = useDebounce(text);
  const [result, setResult] = useState(null); // { data, total, totalPages, ... } from the server
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);
  const reload = () => setReloadCount((c) => c + 1);

  // Changes some parameters. An empty value removes one. Any filter change goes back to page 1.
  const setParam = (changes, options = { replace: true }) => {
    const next = new URLSearchParams(params);
    if (!('page' in changes)) next.delete('page');
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, options);
  };

  // Typing settles after a pause, then goes into the address
  useEffect(() => {
    if (typed === text && typed !== search) setParam({ q: typed });
  }, [typed]);
  // Back and Forward change the address, so the box follows it
  useEffect(() => setText(search), [search]);

  // The server does the searching and the paging. The query string is the dependency.
  const query = params.toString();
  useEffect(() => {
    let ignore = false;
    setError('');
    Promise.all([listDecisions({ q: search, status: status === 'all' ? '' : status, page, limit: 10 }), getStats()])
      .then(([list, counts]) => {
        if (ignore) return;
        setResult(list);
        setStats(counts);
      })
      .catch((err) => !ignore && setError(getErrorMessage(err)));
    return () => {
      ignore = true;
    };
  }, [query, reloadCount]);

  // Deleting the last item on the last page would leave an empty page: step back
  useEffect(() => {
    if (result && result.totalPages > 0 && result.page > result.totalPages) {
      setParam({ page: String(result.totalPages) });
    }
  }, [result]);

  const run = async (action, message) => {
    try {
      await action();
      showToast(message);
      reload();
      return true;
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
      return false;
    }
  };

  const handleApprove = (d) => run(() => changeStatus(d._id, 'accepted'), 'Decision approved');
  const handleDelete = async (d) => {
    if (!window.confirm(`Delete "${d.title}"?`)) return;
    if (await run(() => deleteDecision(d._id), 'Decision deleted')) {
      window.dispatchEvent(new Event('decisions:deleted'));
    }
  };

  const decisions = result?.data;

  return (
    <>
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-end">
        <div className="lg:col-span-8 flex flex-col gap-gutter-xs">
          <span className="font-mono text-mono-sm text-light-on-surface-variant uppercase">Architecture Index</span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">Decisions</h1>
        </div>
        <div className="lg:col-span-4 flex lg:justify-end">
          <Link to="/decisions/new" className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-accent text-on-accent rounded transition-colors duration-state-change ease-state-change hover:bg-light-inverse-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
            <Icon name="add" className="text-[18px]" />
            <span className="font-label text-label-lg">New decision</span>
          </Link>
        </div>
      </section>

      <section aria-label="Search and filters" className="p-gutter-lg bg-light-surface-container-low rounded grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center">
        <div className="lg:col-span-5">
          <label className="flex flex-col gap-gutter-xs">
            <span className="sr-only font-label text-label-sm">Search decisions</span>
            <div className="relative flex items-center">
              <Icon name="search" className="text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none" />
              <input type="search" maxLength={LIMITS.SEARCH_MAX} value={text} onChange={(e) => setText(e.target.value)} placeholder="Search title, tag, author..." className="w-full pl-10 pr-gutter-md py-gutter-sm bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-on-surface-variant border-0 rounded font-body text-body-md focus:ring-2 focus:ring-accent transition-colors duration-state-change" />
            </div>
          </label>
        </div>

        <div className="lg:col-span-7 flex flex-wrap items-center lg:justify-end gap-gutter-xs" role="group" aria-label="Status filter">
          {FILTERS.map(([value, icon, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={status === value}
              onClick={() => setParam({ status: value === 'all' ? '' : value })}
              className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded ${
                status === value
                  ? 'bg-light-inverse-surface text-light-inverse-on-surface'
                  : 'bg-light-surface-container text-light-on-surface-variant hover:bg-light-surface-container-highest'
              } font-label text-label-sm transition-colors duration-state-change`}
            >
              <Icon name={icon} className="text-[14px]" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      {error && (
        <State role="alert">
          {error}
          <button type="button" className="text-accent" onClick={reload}>Try again</button>
        </State>
      )}
      {!error && !decisions && <State>Loading decisions…</State>}

      {!error && decisions && stats && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {result.total} / {stats.total}
            </span>
            {user.role === 'admin' && (
              <div className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-accent-container text-on-accent-container rounded-sm">
                <Icon name="verified_user" className="text-[14px]" />
                <span className="font-label text-label-sm">Admin mode</span>
              </div>
            )}
          </div>

          <section aria-label="Decision records" className="flex flex-col gap-gutter-md">
            {decisions.map((d) => (
              <article key={d._id} className="p-gutter-lg bg-light-surface-container-low hover:bg-light-surface-container rounded transition-colors duration-state-change grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-start">
                <div className="lg:col-span-8 flex flex-col gap-gutter-sm">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">{adr(d.adrNumber)}</span>
                    <StatusBadge status={d.status} />
                    <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      <Icon name="calendar_today" className="text-[14px]" />
                      {formatDate(d.createdAt)}
                    </span>
                  </div>
                  <Link to={`/decisions/${d._id}`} className="group focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent rounded">
                    <h2 className="font-headline text-headline-md text-light-on-surface group-hover:text-accent transition-colors duration-state-change break-words">{d.title}</h2>
                  </Link>
                  <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty line-clamp-2">{d.context}</p>
                  <div className="flex flex-wrap items-center gap-gutter-xs pt-gutter-xs">
                    {d.tags.map((tag) => (
                      <span key={tag} className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-light-surface-container text-light-on-surface-variant rounded-sm font-mono text-mono-sm">
                        <Icon name="sell" className="text-[12px]" />
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-4 flex flex-col lg:items-end justify-between gap-gutter-md h-full">
                  <div className="flex flex-wrap items-center gap-gutter-md text-light-on-surface-variant">
                    <span className="inline-flex items-center gap-gutter-xs font-body text-body-md">
                      <Icon name="person" className="text-[16px]" />
                      {d.author?.name ?? 'Unknown'}
                    </span>
                    <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm tabular-nums" title="Linked decisions">
                      <Icon name="link" className="text-[16px]" />
                      {d.related.length + (d.supersedes ? 1 : 0) + (d.supersededBy ? 1 : 0)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    {canAccept(d, user) && (
                      <button type="button" onClick={() => handleApprove(d)} aria-label="Approve decision" title="Approve" className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-accent text-on-accent rounded font-label text-label-sm hover:bg-light-inverse-surface transition-colors duration-state-change">
                        <Icon name="check" className="text-[16px]" />
                        <span>Approve</span>
                      </button>
                    )}
                    {canModify(d, user) && (
                      <Link to={`/decisions/${d._id}/edit`} aria-label="Edit decision" title="Edit" className={BTN_ICON_EDIT}>
                        <Icon name="edit" className="text-[18px]" />
                      </Link>
                    )}
                    {canDelete(d, user) && (
                      <button type="button" onClick={() => handleDelete(d)} aria-label="Delete decision" title="Delete" className={BTN_ICON_DELETE}>
                        <Icon name="delete" className="text-[18px]" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </section>

          {decisions.length === 0 && (
            <div className="p-section bg-light-surface-container-low rounded flex flex-col items-center text-center gap-gutter-md">
              <Icon name="manage_search" className="text-[32px] text-light-on-surface-variant" />
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-md text-light-on-surface">No matching decisions</h2>
                <p className="font-body text-body-md text-light-on-surface-variant">Try clearing your search query or switching the status filter.</p>
              </div>
            </div>
          )}

          {result.totalPages > 1 && (
            <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-gutter-md">
              <button type="button" disabled={result.page <= 1} onClick={() => setParam({ page: String(result.page - 1) }, { replace: false })} className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-surface-container-highest text-light-on-surface rounded font-label text-label-lg hover:bg-light-surface-dim transition-colors duration-state-change disabled:opacity-50">
                <Icon name="arrow_back" className="text-[18px]" />
                <span>Previous</span>
              </button>
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {result.page} / {result.totalPages}
              </span>
              <button type="button" disabled={result.page >= result.totalPages} onClick={() => setParam({ page: String(result.page + 1) }, { replace: false })} className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-surface-container-highest text-light-on-surface rounded font-label text-label-lg hover:bg-light-surface-dim transition-colors duration-state-change disabled:opacity-50">
                <span>Next</span>
                <Icon name="arrow_forward" className="text-[18px]" />
              </button>
            </nav>
          )}
        </>
      )}
    </>
  );
}
