import { useEffect, useState } from 'react';
import { getErrorMessage } from '../services/api';
import useDebounce from '../hooks/useDebounce';
import { listDecisions } from '../services/decisions';
import { adr } from '../utils/adr';
import { ERROR_TEXT, INPUT } from './ui';
import { LIMITS } from '../utils/limits';

const SMALL = 'inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded font-label text-label-sm transition-colors duration-state-change disabled:opacity-50';
const QUIET = `${SMALL} bg-light-surface-container-highest text-light-on-surface hover:bg-light-surface-dim`;

// Picks which accepted decision replaces this one
export default function SupersedePanel({ decision, onConfirm, onCancel, onMark }) {
  const [choices, setChoices] = useState(null); // null while loading
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const typed = useDebounce(search);

  // The server searches, so a long list never has to be downloaded
  useEffect(() => {
    let ignore = false;
    listDecisions({ status: 'accepted', q: typed, sort: 'title', limit: 50 })
      // Not itself, and not one that already replaces something
      .then(({ data }) => {
        if (ignore) return;
        setChoices(data.filter((d) => d._id !== decision._id && !d.supersedes));
        setError('');
      })
      .catch((err) => !ignore && setError(getErrorMessage(err)));
    return () => {
      ignore = true;
    };
  }, [decision._id, typed]);

  if (error) return <p className={ERROR_TEXT}>{error}</p>;
  if (!choices) return <p className="font-body text-body-md text-light-on-surface-variant">Loading decisions…</p>;

  return (
    <div className="flex flex-col gap-gutter-sm">
      <input type="search" maxLength={LIMITS.SEARCH_MAX} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search accepted decisions..." aria-label="Search replacement decisions" className={INPUT} />
      {choices.length === 0 ? (
        <p className="font-body text-body-md text-light-on-surface-variant">No accepted decision is available as a replacement.</p>
      ) : (
        <select aria-label="Replacement decision" value={selected} onChange={(e) => setSelected(e.target.value)} className={INPUT}>
          <option value="">Choose the replacement…</option>
          {choices.map((d) => (
            <option key={d._id} value={d._id}>{adr(d.adrNumber)} · {d.title}</option>
          ))}
        </select>
      )}
      <div className="flex flex-wrap gap-gutter-sm">
        <button type="button" disabled={!selected} onClick={() => onConfirm(selected)} className={`${SMALL} bg-accent text-on-accent hover:bg-light-inverse-surface`}>Confirm</button>
        <button type="button" onClick={onMark} className={QUIET}>Mark without replacement</button>
        <button type="button" onClick={onCancel} className={QUIET}>Cancel</button>
      </div>
    </div>
  );
}
