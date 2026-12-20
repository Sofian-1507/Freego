import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import DecisionCard from '../components/DecisionCard';
import Icon from '../components/Icon';
import Pagination from '../components/Pagination';
import SearchBar from '../components/SearchBar';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import { changeStatus, deleteDecision, listDecisions } from '../services/decisions';

const STATUS_FILTERS = ['', 'proposed', 'accepted', 'rejected', 'superseded']; // '' = all

export default function DecisionList() {
  // The filters live in the address bar (?q=...&status=...), not in component state
  const [searchParams, setSearchParams] = useSearchParams();
  const showToast = useToast();
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reloadCount, setReloadCount] = useState(0);

  const query = searchParams.toString();
  const status = searchParams.get('status') || '';

  // Changes some parameters. An empty value removes one. Any filter change goes to page 1.
  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams);
    next.delete('page');
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setSearchParams(next);
  };

  // Fetch again whenever the address changes, or after an approve or delete
  useEffect(() => {
    let ignore = false; // a slow, older response must not replace a newer one
    setLoading(true);
    setError('');
    listDecisions(Object.fromEntries(new URLSearchParams(query)))
      .then((data) => {
        if (!ignore) setResult(data);
      })
      .catch((err) => {
        if (!ignore) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [query, reloadCount]);

  // Deleting the last item on the last page would leave an empty page: step back
  useEffect(() => {
    if (result && result.totalPages > 0 && result.page > result.totalPages) {
      updateParams({ page: String(result.totalPages) });
    }
  }, [result]);

  const reload = () => setReloadCount((count) => count + 1);

  // Runs an action, shows the outcome, then refreshes the list
  const run = async (action, message) => {
    try {
      await action();
      showToast(message);
      reload();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleApprove = (d) => run(() => changeStatus(d._id, 'accepted'), 'Decision approved');
  const handleDelete = (d) => {
    if (window.confirm(`Delete "${d.title}"?`)) {
      run(() => deleteDecision(d._id), 'Decision deleted');
    }
  };

  return (
    <>
      <div className="row between">
        <div>
          <span className="kicker">Architecture index</span>
          <h1>Decisions</h1>
        </div>
        <Link to="/decisions/new" className="btn btn-primary">
          <Icon name="add" /> New decision
        </Link>
      </div>

      <section className="panel stack" aria-label="Search and filters">
        <div className="two">
          <SearchBar
            label="Search decisions"
            placeholder="Search title, context, tags..."
            value={searchParams.get('q') || ''}
            onSearch={(q) => updateParams({ q })}
          />
          <SearchBar
            label="Filter by tag"
            placeholder="Filter by exact tag..."
            value={searchParams.get('tag') || ''}
            onSearch={(tag) => updateParams({ tag })}
          />
        </div>
        <div className="row between">
          <div className="row" role="group" aria-label="Status filter">
            {STATUS_FILTERS.map((value) => (
              <button
                key={value}
                type="button"
                className={`btn btn-small ${status === value ? 'btn-selected' : ''}`}
                aria-pressed={status === value}
                onClick={() => updateParams({ status: value })}
              >
                {value || 'all'}
              </button>
            ))}
          </div>
          <label className="row">
            <span className="label">Sort</span>
            <select value={searchParams.get('sort') || 'newest'} onChange={(e) => updateParams({ sort: e.target.value })}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="title">Title A–Z</option>
            </select>
          </label>
        </div>
      </section>

      {loading && <p className="state">Loading decisions…</p>}

      {!loading && error && (
        <div className="state stack" role="alert">
          <p>{error}</p>
          <div>
            <button type="button" className="btn" onClick={reload}>
              Try again
            </button>
          </div>
        </div>
      )}

      {!loading && !error && result?.data.length === 0 && (
        <div className="state">
          <h2>No matching decisions</h2>
          <p className="muted">Try clearing the search or filters, or record a new decision.</p>
        </div>
      )}

      {!loading && !error && result?.data.length > 0 && (
        <>
          <span className="mono muted">
            {result.data.length} of {result.total}
          </span>
          <section className="stack" aria-label="Decision records">
            {result.data.map((decision) => (
              <DecisionCard key={decision._id} decision={decision} onApprove={handleApprove} onDelete={handleDelete} />
            ))}
          </section>
          <Pagination page={result.page} totalPages={result.totalPages} onChange={(page) => updateParams({ page: String(page) })} />
        </>
      )}
    </>
  );
}
