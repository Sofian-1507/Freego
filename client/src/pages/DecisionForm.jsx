import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import OptionRows, { newOption } from '../components/OptionRows';
import { BTN_PRIMARY, ERROR_TEXT, FEEDBACK, FIELD_LABEL, Icon, INPUT, PANEL, State } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useDebounce from '../hooks/useDebounce';
import { getErrorMessage, getFieldErrors } from '../services/api';
import {
  createDecision, getDecision, getStats, listDecisions, relateDecision, unrelateDecision, updateDecision,
} from '../services/decisions';
import { adr } from '../utils/adr';
import { LIMITS } from '../utils/limits';
import { canModify } from '../utils/permissions';

const emptyForm = () => ({
  title: '',
  context: '',
  options: [newOption(), newOption()],
  chosen: '', // key of the picked option, 'legacy' for older free text, or '' for not decided yet
  rationale: '',
  tags: '', // comma separated, as typed
});

// The same rules as the server (server/src/middleware/decisionValidators.js), so a mistake
// shows before anything is sent. Which option won, and why, can be filled in later.
const validate = (form) => {
  const errors = {};
  const length = form.title.trim().length;
  if (length < LIMITS.TITLE_MIN || length > LIMITS.TITLE_MAX) {
    errors.title = `Title must be ${LIMITS.TITLE_MIN} to ${LIMITS.TITLE_MAX} characters`;
  }
  if (!form.context.trim()) errors.context = 'Context is required';
  else if (form.context.trim().length > LIMITS.CONTEXT_MAX) errors.context = `Context must be at most ${LIMITS.CONTEXT_MAX} characters`;
  if (form.rationale.trim().length > LIMITS.RATIONALE_MAX) errors.rationale = `Rationale must be at most ${LIMITS.RATIONALE_MAX} characters`;

  if (form.options.length < LIMITS.OPTIONS_MIN) errors.options = `At least ${LIMITS.OPTIONS_MIN} options are required`;
  else if (form.options.length > LIMITS.OPTIONS_MAX) errors.options = `At most ${LIMITS.OPTIONS_MAX} options are allowed`;
  form.options.forEach((option, i) => {
    const name = option.name.trim();
    if (!name) errors[`options[${i}].name`] = 'Option name is required';
    else if (name.length > LIMITS.OPTION_NAME_MAX) errors[`options[${i}].name`] = `Option name must be at most ${LIMITS.OPTION_NAME_MAX} characters`;
    for (const [key, label] of [['pros', 'pros'], ['cons', 'cons']]) {
      const lines = toLines(option[key]);
      if (lines.length > LIMITS.POINTS_MAX) errors[`options[${i}].${key}`] = `At most ${LIMITS.POINTS_MAX} ${label} per option`;
      else if (lines.some((line) => line.length > LIMITS.POINT_MAX)) errors[`options[${i}].${key}`] = `Each line must be at most ${LIMITS.POINT_MAX} characters`;
    }
  });

  const tags = toTags(form.tags);
  if (tags.length > LIMITS.TAGS_MAX) errors.tags = `At most ${LIMITS.TAGS_MAX} tags`;
  else if (tags.some((tag) => tag.length > LIMITS.TAG_MAX)) errors.tags = `Each tag must be at most ${LIMITS.TAG_MAX} characters`;
  return errors;
};

// "a\n\n b " -> ['a', 'b']
const toLines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);

const toTags = (text) => [...new Set(text.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))];

// Turns the form state into the shape the API expects
const toBody = (form, legacyDecision) => {
  const picked = form.options.find((o) => o.key === form.chosen);
  return {
    title: form.title,
    context: form.context,
    options: form.options.map((o) => ({ name: o.name, pros: toLines(o.pros), cons: toLines(o.cons) })),
    decision: form.chosen === 'legacy' ? legacyDecision : picked?.name.trim() ?? '',
    rationale: form.rationale,
    tags: toTags(form.tags),
  };
};

// Used for both create (/decisions/new) and edit (/decisions/:id/edit)
export default function DecisionForm() {
  const { id } = useParams(); // only set when editing
  const { user } = useAuth();
  const navigate = useNavigate();
  const showToast = useToast();

  const [form, setForm] = useState(emptyForm);
  const [original, setOriginal] = useState(null); // the decision being edited
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState([]); // ids of the decisions this one is linked to
  const [known, setKnown] = useState({}); // id -> { title, adrNumber }, for everything shown
  const [found, setFound] = useState([]); // search results for the Links box
  const [linkSearch, setLinkSearch] = useState('');
  const typedLink = useDebounce(linkSearch);
  const [nextNumber, setNextNumber] = useState(null);

  // The Links box asks the server for a few decisions instead of loading them all
  useEffect(() => {
    let ignore = false;
    listDecisions({ q: typedLink, limit: 8 })
      .then(({ data }) => {
        if (ignore) return;
        setFound(data);
        setKnown((k) => ({ ...k, ...Object.fromEntries(data.map((d) => [d._id, d])) }));
      })
      .catch(() => {}); // the rest of the form still works without suggestions
    return () => {
      ignore = true;
    };
  }, [typedLink]);

  useEffect(() => {
    if (!id) getStats().then((s) => setNextNumber(s.nextAdrNumber)).catch(() => {});
  }, [id]);

  useEffect(() => {
    if (!id) return;
    getDecision(id)
      .then((d) => {
        setOriginal(d);
        setPicked(d.related.map((link) => link._id));
        setKnown((k) => ({ ...k, ...Object.fromEntries(d.related.map((link) => [link._id, link])) }));
        const options = d.options.map(newOption);
        // Which option was picked. Older free text that matches no option is kept as it is.
        const match = options.find((o) => o.name.trim().toLowerCase() === d.decision.trim().toLowerCase());
        setForm({
          title: d.title,
          context: d.context,
          options,
          chosen: match?.key ?? (d.decision ? 'legacy' : ''),
          rationale: d.rationale,
          tags: d.tags.join(', '),
        });
      })
      .catch((err) => setLoadError(getErrorMessage(err)));
  }, [id]);

  if (loadError) return <State role="alert">{loadError}</State>;
  // Also true while moving between two edit pages: never show one decision under another's id
  if (id && original?._id !== id) return <State>Loading…</State>;
  if (original && !canModify(original, user)) {
    return <State>Only the author or an admin can edit this decision.</State>;
  }

  // Accepted and superseded decisions are the record, so only their tags can change
  const locked = ['accepted', 'superseded'].includes(original?.status);
  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = locked ? {} : validate(form);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) {
      setFormError('Please fix the highlighted fields.');
      return;
    }

    setBusy(true);
    try {
      let saved;
      if (!id) saved = await createDecision(toBody(form));
      else saved = await updateDecision(id, locked ? { tags: toTags(form.tags) } : toBody(form, original.decision));
      // Links have their own routes. The decision is already saved if one fails,
      // so report it and still leave the form, or a second Submit would create a duplicate.
      try {
        // Add the new links and remove the ones that were unticked
        const before = (original?.related ?? []).map((link) => link._id);
        for (const other of picked.filter((x) => !before.includes(x))) await relateDecision(saved._id, other);
        for (const other of before.filter((x) => !picked.includes(x))) await unrelateDecision(saved._id, other);
        showToast(id ? 'Decision updated' : 'Decision recorded');
      } catch (error) {
        showToast(`Saved, but: ${getErrorMessage(error)}`, 'error');
      }
      navigate(`/decisions/${saved._id}`);
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
      setBusy(false);
    }
  };

  const cancelTo = id ? `/decisions/${id}` : '/';

  // Ticked decisions first, then search results that aren't ticked yet
  const options = [
    ...picked.map((pid) => ({ _id: pid, ...known[pid] })),
    ...found.filter((d) => d._id !== id && !picked.includes(d._id)),
  ];
  const number = id ? adr(original.adrNumber) : nextNumber && adr(nextNumber);
  const fieldError = (name) =>
    errors[name] && <span className={ERROR_TEXT} role="alert">{errors[name]}</span>;
  const label = (icon, text, hint) => (
    <span className={FIELD_LABEL}>
      <Icon name={icon} className="text-[14px]" />
      {text}
      {hint && <span className="font-body text-light-on-surface-variant"> {hint}</span>}
    </span>
  );
  // The choices for "Which one did you pick?": the options typed above that have a name
  const choices = [
    ...form.options.filter((o) => o.name.trim()).map((o) => ({ value: o.key, text: o.name.trim() })),
    ...(form.chosen === 'legacy' ? [{ value: 'legacy', text: `${original.decision} (as written before)` }] : []),
  ];

  return (
    <div className="w-full max-w-[720px] mx-auto flex flex-col gap-gutter-xl">
      <div>
        <Link to={cancelTo} className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change">
          <Icon name="arrow_back" className="text-[18px]" />
          <span>Decisions</span>
        </Link>
      </div>

      <section className="flex flex-col gap-gutter-xs">
        <span className="font-mono text-mono-sm text-light-on-surface-variant uppercase">{number}</span>
        <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">{id ? 'Edit decision' : 'New decision'}</h1>
      </section>

      <form onSubmit={handleSubmit} noValidate className={PANEL}>
        {locked && (
          <p className={FEEDBACK}>
            This decision is {original.status}. Only its tags can change.
            {original.status === 'accepted' && ' To change anything else, supersede it with a new decision.'}
          </p>
        )}

        <label className="flex flex-col gap-gutter-xs">
          {label('title', 'Title')}
          <input type="text" maxLength={LIMITS.TITLE_MAX} disabled={locked} value={form.title} onChange={(e) => setField('title', e.target.value)} placeholder="Why we chose..." className={INPUT} />
          {fieldError('title')}
        </label>

        <label className="flex flex-col gap-gutter-xs">
          {label('subject', 'Context', '(what problem are you solving?)')}
          <textarea rows="3" maxLength={LIMITS.CONTEXT_MAX} disabled={locked} value={form.context} onChange={(e) => setField('context', e.target.value)} placeholder="The problem and any limits" className={INPUT} />
          {fieldError('context')}
        </label>

        <OptionRows
          options={form.options}
          errors={errors}
          disabled={locked}
          onChange={(next) => {
            // Errors are keyed by row number, so they are wrong once rows are added or removed
            if (next.length !== form.options.length) setErrors({});
            // If the picked option was removed, go back to "not decided yet"
            const stillThere = form.chosen === 'legacy' || next.some((o) => o.key === form.chosen);
            setForm((current) => ({ ...current, options: next, chosen: stillThere ? current.chosen : '' }));
          }}
        />

        <label className="flex flex-col gap-gutter-xs">
          {label('check_box', 'Decision', '(optional, you can fill this in later)')}
          <select disabled={locked} value={form.chosen} onChange={(e) => setField('chosen', e.target.value === 'legacy' ? 'legacy' : e.target.value === '' ? '' : Number(e.target.value))} aria-label="Which option did you pick?" className={INPUT}>
            <option value="">Not decided yet</option>
            {choices.map((c) => (
              <option key={c.value} value={c.value}>{c.text}</option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-gutter-xs">
          {label('lightbulb', 'Rationale', '(optional)')}
          <textarea rows="2" maxLength={LIMITS.RATIONALE_MAX} disabled={locked} value={form.rationale} onChange={(e) => setField('rationale', e.target.value)} placeholder="Why this one?" className={INPUT} />
          {fieldError('rationale')}
        </label>

        <details open={Boolean(form.tags) || picked.length > 0}>
          <summary className="cursor-pointer font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface">Tags and links (optional)</summary>
          <div className="flex flex-col gap-gutter-lg pt-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              {label('sell', 'Tags', '(separate with commas)')}
              <input type="text" value={form.tags} onChange={(e) => setField('tags', e.target.value)} placeholder="database, backend" className="w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-on-surface-variant border-0 rounded font-mono text-mono-sm focus:ring-2 focus:ring-accent" />
              {fieldError('tags')}
            </label>

            <div className="flex flex-col gap-gutter-sm">
              {label('link', 'Related decisions')}
              <input type="search" maxLength={LIMITS.SEARCH_MAX} value={linkSearch} onChange={(e) => setLinkSearch(e.target.value)} placeholder="Search decisions to link..." aria-label="Search decisions to link" className={INPUT} />
              {options.length === 0 && <span className="font-mono text-mono-sm text-light-on-surface-variant">No decisions found.</span>}
              {options.map((d) => (
                <label key={d._id} className="flex items-center gap-gutter-sm p-gutter-sm bg-light-surface-container rounded cursor-pointer">
                  <input
                    type="checkbox"
                    checked={picked.includes(d._id)}
                    onChange={(e) => setPicked(e.target.checked ? [...picked, d._id] : picked.filter((x) => x !== d._id))}
                    className="rounded-sm border-0 text-accent focus:ring-accent"
                  />
                  <span className="font-mono text-mono-sm text-light-on-surface break-words min-w-0">{adr(d.adrNumber)} · {d.title}</span>
                </label>
              ))}
            </div>
          </div>
        </details>

        {formError && <p className="font-mono text-mono-sm bg-light-error-container text-light-on-error-container px-gutter-sm py-gutter-xs rounded-sm" role="alert">{formError}</p>}

        <div className="flex flex-col sm:flex-row gap-gutter-sm">
          <button type="submit" disabled={busy} className={`${BTN_PRIMARY} sm:w-auto sm:flex-1`}>
            <Icon name="send" className="text-[18px]" />
            <span className="font-label text-label-lg">{busy ? 'Saving…' : id ? 'Save changes' : 'Save decision'}</span>
          </button>
          <Link to={cancelTo} className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm bg-light-surface-container text-light-on-surface rounded font-label text-label-lg hover:bg-light-surface-container-highest transition-colors duration-state-change">
            <Icon name="close" className="text-[18px]" />
            <span>Cancel</span>
          </Link>
        </div>
      </form>
    </div>
  );
}
