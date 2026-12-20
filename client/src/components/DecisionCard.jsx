import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { canAccept, canDelete, canModify } from '../utils/permissions';
import { formatDate } from '../utils/format';
import Icon from './Icon';
import StatusBadge from './StatusBadge';

export default function DecisionCard({ decision, onApprove, onDelete }) {
  const { user } = useAuth();
  const links =
    decision.related.length + (decision.supersedes ? 1 : 0) + (decision.supersededBy ? 1 : 0);

  return (
    <article className="card columns">
      <div className="stack">
        <div className="row">
          <StatusBadge status={decision.status} />
          <span className="mono muted">{formatDate(decision.createdAt)}</span>
        </div>
        <h2>
          <Link className="card-title" to={`/decisions/${decision._id}`}>
            {decision.title}
          </Link>
        </h2>
        <p className="muted clamp">{decision.context}</p>
        <div className="row">
          {decision.tags.map((tag) => (
            <span key={tag} className="tag">
              <Icon name="sell" /> {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="stack">
        <div className="row muted">
          <span>
            <Icon name="person" /> {decision.author?.name ?? 'Unknown'}
          </span>
          <span className="mono" title="Linked decisions">
            <Icon name="link" /> {links}
          </span>
        </div>
        <div className="row">
          {canAccept(decision, user) && (
            <button type="button" className="btn btn-primary btn-small" onClick={() => onApprove(decision)}>
              <Icon name="check" /> Approve
            </button>
          )}
          {canModify(decision, user) && (
            <Link className="btn btn-small" to={`/decisions/${decision._id}/edit`} aria-label="Edit decision">
              <Icon name="edit" />
            </Link>
          )}
          {canDelete(decision, user) && (
            <button type="button" className="btn btn-danger btn-small" onClick={() => onDelete(decision)} aria-label="Delete decision">
              <Icon name="delete" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
