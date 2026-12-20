import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import StatusBadge from '../components/StatusBadge';
import SupersedePanel from '../components/SupersedePanel';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import { changeStatus, deleteDecision, getDecision, supersedeDecision } from '../services/decisions';
import { canAccept, canDelete, canModify, canReject, canSupersede } from '../utils/permissions';
import { formatDate } from '../utils/format';

// The API sends linked decisions as ids, so fetch each one for its title and status
const loadLinks = async (decision) => {
  const wanted = [
    ['Supersedes', decision.supersedes],
    ['Superseded by', decision.supersededBy],
    ...decision.related.map((id) => ['Related', id]),
  ].filter(([, id]) => id);

  // allSettled: one deleted link must not break the whole page
  const results = await Promise.allSettled(wanted.map(([, id]) => getDecision(id)));
  return results.flatMap((r, i) =>
    r.status === 'fulfilled' ? [{ kind: wanted[i][0], ...r.value }] : []
  );
};

export default function DecisionDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const showToast = useToast();

  const [decision, setDecision] = useState(null);
  const [links, setLinks] = useState([]);
  const [error, setError] = useState('');
  const [superseding, setSuperseding] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const found = await getDecision(id);
        const linked = await loadLinks(found);
        if (ignore) return;
        setDecision(found);
        setLinks(linked);
        setError('');
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err));
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [id, reloadCount]);

  // Close the supersede picker when following a link to another decision
  useEffect(() => setSuperseding(false), [id]);

  if (error) return <p className="state" role="alert">{error}</p>;
  // The id check avoids showing the previous decision while the next one loads
  if (!decision || decision._id !== id) return <p className="state">Loading…</p>;

  const run = async (action, message) => {
    try {
      await action();
      showToast(message);
      setSuperseding(false);
      setReloadCount((count) => count + 1); // read the new state from the server
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const setStatus = (status, message) => run(() => changeStatus(id, status), message);

  const handleMarkSuperseded = () => {
    if (window.confirm('Mark as superseded with no replacement? This cannot be undone.')) {
      setStatus('superseded', 'Marked as superseded');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${decision.title}"?`)) return;
    try {
      await deleteDecision(id);
      showToast('Decision deleted');
      navigate('/');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <>
      <Link to="/" className="muted">
        <Icon name="arrow_back" /> Decisions
      </Link>

      <section className="columns">
        <div className="stack">
          <div>
            <StatusBadge status={decision.status} />
          </div>
          <h1>{decision.title}</h1>
          <div className="row">
            {decision.tags.map((tag) => (
              <Link key={tag} className="tag" to={`/?tag=${encodeURIComponent(tag)}`}>
                <Icon name="sell" /> {tag}
              </Link>
            ))}
          </div>
        </div>

        <aside className="panel stack">
          <div className="two">
            <div>
              <div className="label muted">Author</div>
              {decision.author?.name ?? 'Unknown'}
            </div>
            <div>
              <div className="label muted">Created</div>
              <span className="mono">{formatDate(decision.createdAt)}</span>
            </div>
            <div>
              <div className="label muted">Updated</div>
              <span className="mono">{formatDate(decision.updatedAt)}</span>
            </div>
          </div>

          {/* Each button appears only if the server would allow it */}
          <div className="row">
            {canAccept(decision, user) && (
              <button type="button" className="btn btn-primary btn-small" onClick={() => setStatus('accepted', 'Decision approved')}>
                <Icon name="check_circle" /> Approve
              </button>
            )}
            {canReject(decision, user) && (
              <button type="button" className="btn btn-small" onClick={() => setStatus('rejected', 'Decision rejected')}>
                <Icon name="cancel" /> Reject
              </button>
            )}
            {canSupersede(decision, user) && (
              <>
                <button type="button" className="btn btn-small" onClick={() => setSuperseding(true)}>
                  <Icon name="swap_horiz" /> Supersede
                </button>
                <button type="button" className="btn btn-small" onClick={handleMarkSuperseded}>
                  Mark superseded
                </button>
              </>
            )}
            {canModify(decision, user) && (
              <Link className="btn btn-small" to={`/decisions/${id}/edit`}>
                <Icon name="edit" /> Edit
              </Link>
            )}
            {canDelete(decision, user) && (
              <button type="button" className="btn btn-danger btn-small" onClick={handleDelete}>
                <Icon name="delete" /> Delete
              </button>
            )}
          </div>

          {superseding && canSupersede(decision, user) && (
            <SupersedePanel
              decision={decision}
              onCancel={() => setSuperseding(false)}
              onConfirm={(newId) => run(() => supersedeDecision(id, newId), 'Decision superseded')}
            />
          )}
        </aside>
      </section>

      <div className="columns">
        <div className="stack">
          <h2>
            <Icon name="subject" /> Context
          </h2>
          <p className="long-text">{decision.context}</p>

          <h2>
            <Icon name="compare_arrows" /> Options
          </h2>
          <div className="two">
            {decision.options.map((option, index) => (
              <article key={index} className="panel option stack">
                <div className="row between">
                  <h3>{option.name}</h3>
                  <span className="mono muted">{String(index + 1).padStart(2, '0')}</span>
                </div>
                {[
                  ['Pros', 'add_circle', option.pros],
                  ['Cons', 'do_not_disturb_on', option.cons],
                ].map(([label, icon, items]) => (
                  <div key={label}>
                    <span className="label">
                      <Icon name={icon} /> {label}
                    </span>
                    {items.length === 0 ? (
                      <p className="muted">None listed</p>
                    ) : (
                      <ul className="muted">
                        {items.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </article>
            ))}
          </div>

          <section className="panel final stack">
            <span className="kicker">Decision</span>
            <h2>{decision.decision || 'Not recorded yet'}</h2>
            <span className="kicker">Rationale</span>
            <p className="long-text">{decision.rationale || 'Not recorded yet'}</p>
          </section>
        </div>

        <aside className="stack">
          <h2>
            <Icon name="link" /> Linked
          </h2>
          {links.length === 0 && <p className="muted">No linked decisions.</p>}
          {links.map((link) => (
            <Link key={`${link.kind}-${link._id}`} to={`/decisions/${link._id}`} className="card stack card-title">
              <span className="row between">
                <span className="kicker">{link.kind}</span>
                <StatusBadge status={link.status} />
              </span>
              <h3>{link.title}</h3>
            </Link>
          ))}
        </aside>
      </div>
    </>
  );
}
