import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import SupersedePanel from '../components/SupersedePanel';
import { BTN_ICON_DELETE, FEEDBACK, Icon, State } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import { changeStatus, deleteDecision, getDecision, supersedeDecision } from '../services/decisions';
import { adr } from '../utils/adr';
import { formatDate } from '../utils/format';
import { canAccept, canDelete, canModify, canReject, canSupersede } from '../utils/permissions';

const LINK_BADGE = {
  proposed: ['bg-accent-container text-on-accent-container', 'radio_button_unchecked'],
  accepted: ['bg-light-inverse-surface text-light-inverse-on-surface', 'check_circle'],
  rejected: ['bg-light-error-container text-light-on-error-container', 'cancel'],
  superseded: ['bg-light-surface-container-highest text-light-on-surface-variant', 'swap_horiz'],
};

const ADMIN_BTN =
  'inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-surface-container-highest text-light-on-surface rounded font-label text-label-sm hover:bg-light-surface-dim transition-colors duration-state-change';
const META_LABEL = 'inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface-variant';
const SECTION_HEADING = 'inline-flex items-center gap-gutter-sm font-headline text-headline-lg text-light-on-surface';
const KICKER = 'inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-light-on-surface-variant uppercase';

// The option named in the decision text is the chosen one
const isChosen = (option, decision) => decision.toLowerCase().includes(option.name.toLowerCase());

function Option({ option, number, chosen }) {
  const tone = chosen ? 'text-on-accent-container' : null;
  return (
    <article className={`p-gutter-lg ${chosen ? 'bg-accent-container' : 'bg-light-surface-container-low'} rounded flex flex-col gap-gutter-md h-full`}>
      <header className="flex items-center justify-between gap-gutter-sm">
        <h3 className={`font-headline text-headline-md ${tone ?? 'text-light-on-surface'} break-words min-w-0`}>{option.name}</h3>
        {chosen ? (
          <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-on-accent-container">
            <Icon name="check_circle" className="text-[14px]" />
            CHOSEN
          </span>
        ) : (
          <span className="font-mono text-mono-sm text-light-on-surface-variant">{number}</span>
        )}
      </header>
      <div className="flex flex-col gap-gutter-sm">
        {[
          ['Pros', 'add_circle_outline', option.pros],
          ['Cons', 'remove_circle_outline', option.cons],
        ].map(([label, icon, items]) => (
          <div key={label} className="flex flex-col gap-gutter-xs">
            <span className={`inline-flex items-center gap-gutter-xs font-label text-label-sm ${tone ?? 'text-light-on-surface'}`}>
              <Icon name={icon} className="text-[16px]" />
              {label}
            </span>
            <ul className={`flex flex-col gap-gutter-xs font-body text-body-md ${tone ?? 'text-light-on-surface-variant'}`}>
              {items.length === 0 ? <li>None listed</li> : items.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </article>
  );
}

export default function DecisionDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const showToast = useToast();

  const [decision, setDecision] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [superseding, setSuperseding] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let ignore = false;
    getDecision(id)
      .then((found) => {
        if (ignore) return;
        setDecision(found);
        setError('');
      })
      .catch((err) => !ignore && setError(getErrorMessage(err)));
    return () => {
      ignore = true;
    };
  }, [id, reloadCount]);

  // Tell the footer which decision this is
  useEffect(() => {
    if (decision?._id === id && decision.adrNumber) {
      window.dispatchEvent(new CustomEvent('decision:number', { detail: adr(decision.adrNumber) }));
    }
  }, [decision, id]);

  // Reset when following a link to another decision
  useEffect(() => {
    setSuperseding(false);
    setFeedback('');
  }, [id]);

  if (error) return <State role="alert">{error}</State>;
  // The id check avoids showing the previous decision while the next one loads
  if (!decision || decision._id !== id) return <State>Loading…</State>;

  const run = async (action, status) => {
    try {
      await action();
      setFeedback(`Status updated to ${status.toUpperCase()}`);
      setSuperseding(false);
      setReloadCount((count) => count + 1);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const setStatus = (status) => run(() => changeStatus(id, status), status);

  const handleMarkSuperseded = () => {
    if (window.confirm('Mark as superseded with no replacement? This cannot be undone.')) {
      setStatus('superseded');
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

  // The server sends linked decisions with their title, status and number
  const links = [decision.supersedes, decision.supersededBy, ...decision.related].filter(
    (link, i, all) => link && all.findIndex((other) => other?._id === link._id) === i
  );
  const isAdmin = user.role === 'admin';

  const editLink = canModify(decision, user) && (
    <Link to={`/decisions/${id}/edit`} className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-surface-container-highest text-light-on-surface rounded font-label text-label-lg hover:bg-light-surface-dim transition-colors duration-state-change">
      <Icon name="edit" className="text-[18px]" />
      <span>Edit</span>
    </Link>
  );

  return (
    <>
      <div>
        <Link to="/" className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change">
          <Icon name="arrow_back" className="text-[18px]" />
          <span>Decisions</span>
        </Link>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-8 flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">{adr(decision.adrNumber)}</span>
            <StatusBadge status={decision.status} />
          </div>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance break-words">{decision.title}</h1>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            {decision.tags.map((tag) => (
              <span key={tag} className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-light-surface-container text-light-on-surface-variant rounded-sm font-mono text-mono-sm">
                <Icon name="sell" className="text-[14px]" />
                {tag}
              </span>
            ))}
          </div>
        </div>

        <aside className="lg:col-span-4 p-gutter-lg bg-light-surface-container-low rounded flex flex-col gap-gutter-lg">
          <dl className="grid grid-cols-2 gap-gutter-md">
            {[
              ['person', 'Author', decision.author?.name ?? 'Unknown'],
              ['verified_user', 'Reviewer', decision.reviewer?.name ?? '—'],
              ['calendar_today', 'Created', formatDate(decision.createdAt), true],
              ['update', 'Updated', formatDate(decision.updatedAt), true],
            ].map(([icon, label, value, mono]) => (
              <div key={label} className="flex flex-col gap-gutter-xs">
                <dt className={META_LABEL}>
                  <Icon name={icon} className="text-[14px]" />
                  {label}
                </dt>
                <dd className={mono ? 'font-mono text-mono-sm text-light-on-surface tabular-nums' : 'font-body text-body-md text-light-on-surface'}>{value}</dd>
              </div>
            ))}
          </dl>

          {/* Each button appears only if the server would allow it */}
          {isAdmin ? (
            <div className="flex flex-wrap gap-gutter-sm pt-gutter-sm">
              {canAccept(decision, user) && (
                <button type="button" onClick={() => setStatus('accepted')} className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm bg-accent text-on-accent rounded font-label text-label-sm hover:bg-light-inverse-surface transition-colors duration-state-change">
                  <Icon name="check_circle" className="text-[16px]" />
                  <span>Approve</span>
                </button>
              )}
              {canReject(decision, user) && (
                <button type="button" onClick={() => setStatus('rejected')} className={ADMIN_BTN}>
                  <Icon name="cancel" className="text-[16px]" />
                  <span>Reject</span>
                </button>
              )}
              {canSupersede(decision, user) && (
                <button type="button" onClick={() => setSuperseding(true)} className={ADMIN_BTN}>
                  <Icon name="swap_horiz" className="text-[16px]" />
                  <span>Supersede</span>
                </button>
              )}
              {editLink}
              {canDelete(decision, user) && (
                <button type="button" onClick={handleDelete} aria-label="Delete decision" title="Delete decision" className={BTN_ICON_DELETE}>
                  <Icon name="delete" className="text-[18px]" />
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap gap-gutter-sm pt-gutter-sm">
              {editLink}
              {canDelete(decision, user) && (
                <button type="button" onClick={handleDelete} className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm bg-light-error-container text-light-on-error-container rounded font-label text-label-lg hover:bg-light-error hover:text-light-on-error transition-colors duration-state-change">
                  <Icon name="delete" className="text-[18px]" />
                  <span>Delete</span>
                </button>
              )}
              {canReject(decision, user) && (
                <button type="button" onClick={() => setStatus('rejected')} className={ADMIN_BTN}>
                  <Icon name="cancel" className="text-[16px]" />
                  <span>Reject</span>
                </button>
              )}
              {canSupersede(decision, user) && (
                <button type="button" onClick={() => setSuperseding(true)} className={ADMIN_BTN}>
                  <Icon name="swap_horiz" className="text-[16px]" />
                  <span>Supersede</span>
                </button>
              )}
            </div>
          )}

          {superseding && canSupersede(decision, user) && (
            <SupersedePanel
              decision={decision}
              onCancel={() => setSuperseding(false)}
              onConfirm={(newId) => run(() => supersedeDecision(id, newId), 'superseded')}
              onMark={handleMarkSuperseded}
            />
          )}

          {feedback && <p className={FEEDBACK}>{feedback}</p>}
        </aside>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
        <div className="lg:col-span-8 flex flex-col gap-section">
          <section className="flex flex-col gap-gutter-md">
            <h2 className={SECTION_HEADING}>
              <Icon name="subject" className="text-[24px] text-light-on-surface-variant" />
              Context
            </h2>
            <p className="font-body text-body-lg text-light-on-surface max-w-prose text-pretty whitespace-pre-wrap break-words">{decision.context}</p>
          </section>

          <section className="flex flex-col gap-gutter-lg">
            <h2 className={SECTION_HEADING}>
              <Icon name="compare_arrows" className="text-[24px] text-light-on-surface-variant" />
              Options
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
              {decision.options.map((option, i) => (
                <Option key={i} option={option} number={String(i + 1).padStart(2, '0')} chosen={isChosen(option, decision.decision)} />
              ))}
            </div>
          </section>

          <section className="p-gutter-xl bg-light-surface-container rounded flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <span className={KICKER}>
                <Icon name="check_box" className="text-[14px]" />
                Decision
              </span>
              <p className="font-headline text-headline-md text-light-on-surface text-pretty break-words">{decision.decision || 'Not recorded yet'}</p>
            </div>
            <div className="flex flex-col gap-gutter-xs max-w-prose">
              <span className={KICKER}>
                <Icon name="lightbulb" className="text-[14px]" />
                Rationale
              </span>
              <p className="font-body text-body-lg text-light-on-surface text-pretty whitespace-pre-wrap break-words">{decision.rationale || 'Not recorded yet'}</p>
            </div>
          </section>
        </div>

        <aside className="lg:col-span-4 flex flex-col gap-gutter-md">
          <h2 className="inline-flex items-center gap-gutter-xs font-headline text-headline-md text-light-on-surface">
            <Icon name="link" className="text-[20px] text-light-on-surface-variant" />
            Linked
          </h2>
          <div className="flex flex-col gap-gutter-md">
            {links.length === 0 && <p className="font-body text-body-md text-light-on-surface-variant">No linked decisions.</p>}
            {links.map((link) => (
              <Link key={link._id} to={`/decisions/${link._id}`} className="p-gutter-lg bg-light-surface-container-low hover:bg-light-surface-container rounded transition-colors duration-state-change flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">{adr(link.adrNumber)}</span>
                  <span className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs ${LINK_BADGE[link.status][0]} rounded-sm font-mono text-mono-sm uppercase`}>
                    <Icon name={LINK_BADGE[link.status][1]} className="text-[12px]" />
                    {link.status}
                  </span>
                </div>
                <h3 className="font-title text-title-md text-light-on-surface">{link.title}</h3>
              </Link>
            ))}
          </div>
        </aside>
      </div>
    </>
  );
}
