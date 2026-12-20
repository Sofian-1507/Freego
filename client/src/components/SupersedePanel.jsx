import { useEffect, useState } from 'react';
import { getErrorMessage } from '../services/api';
import { listAllDecisions } from '../services/decisions';

// Picks which accepted decision replaces this one
export default function SupersedePanel({ decision, onConfirm, onCancel }) {
  const [choices, setChoices] = useState(null); // null while loading
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    listAllDecisions({ status: 'accepted', sort: 'title' })
      // Not itself, and not one that already replaces something
      .then((all) => setChoices(all.filter((d) => d._id !== decision._id && !d.supersedes)))
      .catch((err) => setError(getErrorMessage(err)));
  }, [decision._id]);

  if (error) return <p className="alert">{error}</p>;
  if (!choices) return <p className="muted">Loading decisions…</p>;

  return (
    <div className="stack">
      {choices.length === 0 ? (
        <p className="muted">No accepted decision is available as a replacement.</p>
      ) : (
        <select aria-label="Replacement decision" value={selected} onChange={(e) => setSelected(e.target.value)}>
          <option value="">Choose the replacement…</option>
          {choices.map((d) => (
            <option key={d._id} value={d._id}>
              {d.title}
            </option>
          ))}
        </select>
      )}
      <div className="row">
        <button type="button" className="btn btn-primary btn-small" disabled={!selected} onClick={() => onConfirm(selected)}>
          Confirm
        </button>
        <button type="button" className="btn btn-small" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
