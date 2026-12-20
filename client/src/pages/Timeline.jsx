import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import StatusShape from '../components/StatusShape';
import { State } from '../components/ui';
import useAllDecisions from '../hooks/useAllDecisions';
import useMediaQuery from '../hooks/useMediaQuery';
import { formatDate, formatMonth } from '../utils/format';
import { STATUS } from '../utils/timelineOption';

// The graph draws at most this many decisions, newest first
const MAX_DECISIONS = 100;

// Loaded only when needed, so other pages (and phones) don't download ECharts
const TimelineChart = lazy(() => import('../components/TimelineChart'));

// [newest...] -> { "December 2026": [...], "November 2026": [...] }, order preserved
const groupByMonth = (decisions) =>
  decisions.reduce((groups, d) => {
    const month = formatMonth(d.createdAt);
    groups[month] = [...(groups[month] || []), d];
    return groups;
  }, {});

export default function Timeline() {
  const { decisions, total, ids, error } = useAllDecisions(undefined, MAX_DECISIONS); // newest first
  const [filter, setFilter] = useState(''); // '' means every status
  // Kept apart, so moving the mouse away doesn't clear the keyboard-focused decision
  const [hoverId, setHoverId] = useState(null);
  const [focusId, setFocusId] = useState(null);
  const activeId = hoverId ?? focusId; // the one highlighted in the chart
  const wide = useMediaQuery('(min-width: 768px)');
  const navigate = useNavigate();
  const open = useCallback((id) => navigate(`/decisions/${id}`), [navigate]);

  // useMemo keeps these the same between hovers, so the chart is not fed "new" data
  const visible = useMemo(
    () => (decisions ?? []).filter((d) => !filter || d.status === filter),
    [decisions, filter]
  );

  if (error) return <State role="alert">{error}</State>;
  if (!decisions) return <State>Loading timeline…</State>;

  // "Replaces ADR-002 · Related to ADR-001", so the list says what the lines show
  const describeLinks = (d) =>
    [
      d.supersedes && `Replaces ${ids.get(d.supersedes) ?? 'another decision'}`,
      d.supersededBy && `Replaced by ${ids.get(d.supersededBy) ?? 'another decision'}`,
      d.related.length > 0 && `Related to ${d.related.map((id) => ids.get(id)).filter(Boolean).join(', ')}`,
    ]
      .filter(Boolean)
      .join(' · ');

  return (
    <>
      <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface">Timeline</h1>

      {total > decisions.length && (
        <p className="font-mono text-mono-sm text-light-on-surface-variant bg-light-surface-container-low rounded px-gutter-md py-gutter-sm">
          Showing the newest {decisions.length} of {total} decisions. Older ones are in the Decisions list.
        </p>
      )}

      {decisions.length === 0 ? (
        <State>No decisions recorded yet.</State>
      ) : (
        <>
          {/* Counts are of all decisions. Press one to filter, press again to clear. */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter-md" role="group" aria-label="Filter by status">
            {Object.entries(STATUS).map(([status, { label }]) => (
              <button
                key={status}
                type="button"
                aria-pressed={filter === status}
                onClick={() => setFilter(filter === status ? '' : status)}
                className={`flex flex-col items-start gap-gutter-xs p-gutter-md rounded transition-colors duration-state-change ${
                  filter === status ? 'bg-accent text-on-accent' : 'bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container'
                }`}
              >
                <span className="font-display text-headline-lg">{decisions.filter((d) => d.status === status).length}</span>
                <span className="font-label text-label-sm">{label}</span>
              </button>
            ))}
          </div>

          {/* Legend */}
          <ul className="flex flex-wrap gap-gutter-md font-body text-body-md text-light-on-surface-variant">
            {Object.entries(STATUS).map(([status, { label }]) => (
              <li key={status} className="flex items-center gap-gutter-xs">
                <StatusShape status={status} /> {label}
              </li>
            ))}
            {wide && <li>Solid arrow: old → new. Dashed: related (hover or focus).</li>}
          </ul>

          {visible.length === 0 && <State>No {STATUS[filter]?.label.toLowerCase()} decisions.</State>}

          {wide && visible.length > 0 && (
            <div className="bg-light-surface rounded">
              <Suspense fallback={<State>Loading chart…</State>}>
                <TimelineChart decisions={visible} ids={ids} activeId={activeId} onActive={setHoverId} onOpen={open} />
              </Suspense>
            </div>
          )}

          {Object.entries(groupByMonth(visible)).map(([month, items]) => (
            <section key={month} className="flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-light-on-surface">{month}</h2>
              <ul className="flex flex-col gap-gutter-xs">
                {items.map((d) => (
                  <li key={d._id} className="bg-light-surface-container-low rounded">
                    {/* Focusing or hovering a link highlights the node in the chart */}
                    <Link
                      to={`/decisions/${d._id}`}
                      onFocus={() => setFocusId(d._id)}
                      onBlur={() => setFocusId(null)}
                      onMouseEnter={() => setHoverId(d._id)}
                      onMouseLeave={() => setHoverId(null)}
                      className="flex flex-wrap items-center gap-gutter-sm p-gutter-md text-light-on-surface hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent rounded"
                    >
                      <StatusShape status={d.status} />
                      <span className="font-mono text-mono-sm text-light-on-surface-variant">
                        {ids.get(d._id)} · {formatDate(d.createdAt)}
                      </span>
                      <span className="font-body text-body-md break-words min-w-0">{d.title}</span>
                      <span className="font-body text-body-md text-light-on-surface-variant">
                        {[STATUS[d.status].label, describeLinks(d)].filter(Boolean).join(' · ')}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </>
  );
}
