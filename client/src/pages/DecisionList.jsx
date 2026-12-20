import { Link, useSearchParams } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import { BTN_ICON_DELETE, BTN_ICON_EDIT, Icon, State } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useAllDecisions from '../hooks/useAllDecisions';
import { getErrorMessage } from '../services/api';
import { changeStatus, deleteDecision } from '../services/decisions';
import { formatDate } from '../utils/format';
import { canAccept, canDelete, canModify } from '../utils/permissions';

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
  // The filters live in the address bar (?q=...&status=...)
  const [params, setParams] = useSearchParams();
  const search = params.get('q') || '';
  const status = params.get('status') || 'all';
  const { decisions, error, reload, ids } = useAllDecisions();

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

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

  // As in the template: search matches ID, title, author and tags
  const query = search.trim().toLowerCase();
  const filtered = (decisions ?? []).filter((d) => {
    const matchesStatus = status === 'all' || d.status === status;
    const matchesQuery =
      !query ||
      [ids.get(d._id), d.title, d.author?.name ?? '', ...d.tags].some((v) => v.toLowerCase().includes(query));
    return matchesStatus && matchesQuery;
  });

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
              <input type="search" value={search} onChange={(e) => setParam('q', e.target.value)} placeholder="Search title, tag, author..." className="w-full pl-10 pr-gutter-md py-gutter-sm bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-on-surface-variant border-0 rounded font-body text-body-md focus:ring-2 focus:ring-accent transition-colors duration-state-change" />
            </div>
          </label>
        </div>

        <div className="lg:col-span-7 flex flex-wrap items-center lg:justify-end gap-gutter-xs" role="group" aria-label="Status filter">
          {FILTERS.map(([value, icon, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={status === value}
              onClick={() => setParam('status', value === 'all' ? '' : value)}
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

      {!error && decisions && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {filtered.length} / {decisions.length}
            </span>
            {user.role === 'admin' && (
              <div className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-accent-container text-on-accent-container rounded-sm">
                <Icon name="verified_user" className="text-[14px]" />
                <span className="font-label text-label-sm">Admin mode</span>
              </div>
            )}
          </div>

          <section aria-label="Decision records" className="flex flex-col gap-gutter-md">
            {filtered.map((d) => (
              <article key={d._id} className="p-gutter-lg bg-light-surface-container-low hover:bg-light-surface-container rounded transition-colors duration-state-change grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-start">
                <div className="lg:col-span-8 flex flex-col gap-gutter-sm">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">{ids.get(d._id)}</span>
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

          {filtered.length === 0 && (
            <div className="p-section bg-light-surface-container-low rounded flex flex-col items-center text-center gap-gutter-md">
              <Icon name="manage_search" className="text-[32px] text-light-on-surface-variant" />
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-md text-light-on-surface">No matching decisions</h2>
                <p className="font-body text-body-md text-light-on-surface-variant">Try clearing your search query or switching the status filter.</p>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
