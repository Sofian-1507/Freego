import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import StatusBadge from '../components/StatusBadge';
import { getErrorMessage } from '../services/api';
import { listAllDecisions } from '../services/decisions';
import { formatDate, formatMonth } from '../utils/format';

// [newest...] -> { "December 2026": [...], "November 2026": [...] }, order preserved
const groupByMonth = (decisions) =>
  decisions.reduce((groups, d) => {
    const month = formatMonth(d.createdAt);
    groups[month] = [...(groups[month] || []), d];
    return groups;
  }, {});

export default function Timeline() {
  const [decisions, setDecisions] = useState(null); // null while loading
  const [error, setError] = useState('');

  useEffect(() => {
    listAllDecisions({ sort: 'newest' })
      .then(setDecisions)
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <p className="state" role="alert">{error}</p>;
  if (!decisions) return <p className="state">Loading timeline…</p>;

  // To turn a supersedes / supersededBy id into a title
  const byId = new Map(decisions.map((d) => [d._id, d]));

  const marker = (icon, text, otherId) => (
    <div className="marker">
      <Icon name={icon} />
      <span>
        {text} <Link to={`/decisions/${otherId}`}>{byId.get(otherId)?.title ?? 'another decision'}</Link>
      </span>
    </div>
  );

  return (
    <>
      <h1>Timeline</h1>
      {decisions.length === 0 && <p className="state">No decisions recorded yet.</p>}

      {Object.entries(groupByMonth(decisions)).map(([month, items]) => (
        <section key={month} className="stack">
          <h2>{month}</h2>
          {items.map((d) => (
            <article key={d._id} className="card stack">
              <div className="row">
                <span className="mono muted">{formatDate(d.createdAt)}</span>
                <StatusBadge status={d.status} />
              </div>
              <h3>
                <Link className="card-title" to={`/decisions/${d._id}`}>
                  {d.title}
                </Link>
              </h3>
              {d.supersededBy && marker('swap_horiz', 'Replaced by', d.supersededBy)}
              {d.supersedes && marker('subdirectory_arrow_right', 'Replaces', d.supersedes)}
            </article>
          ))}
        </section>
      ))}
    </>
  );
}
