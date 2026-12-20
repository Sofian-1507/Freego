import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Field from '../components/Field';
import Icon from '../components/Icon';
import OptionRows, { newOption } from '../components/OptionRows';
import TagsInput from '../components/TagsInput';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage, getFieldErrors } from '../services/api';
import { createDecision, getDecision, updateDecision } from '../services/decisions';
import { canModify } from '../utils/permissions';

const emptyForm = () => ({
  title: '',
  context: '',
  options: [newOption(), newOption()],
  decision: '',
  rationale: '',
  tags: [],
});

// The same rules as the server
const validate = (form) => {
  const errors = {};
  const length = form.title.trim().length;
  if (length < 3 || length > 120) errors.title = 'Title must be 3 to 120 characters';
  if (!form.context.trim()) errors.context = 'Context is required';
  if (form.options.length < 2) errors.options = 'At least 2 options are required';
  form.options.forEach((option, i) => {
    if (!option.name.trim()) errors[`options[${i}].name`] = 'Option name is required';
  });
  return errors;
};

// "a\n\n b " -> ['a', 'b']
const toLines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);

// Turns the form state into the shape the API expects
const toBody = (form) => ({
  ...form,
  options: form.options.map((o) => ({ name: o.name, pros: toLines(o.pros), cons: toLines(o.cons) })),
});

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

  useEffect(() => {
    if (!id) return;
    getDecision(id)
      .then((d) => {
        setOriginal(d);
        setForm({
          title: d.title,
          context: d.context,
          options: d.options.map(newOption),
          decision: d.decision,
          rationale: d.rationale,
          tags: d.tags,
        });
      })
      .catch((err) => setLoadError(getErrorMessage(err)));
  }, [id]);

  if (loadError) return <p className="state" role="alert">{loadError}</p>;
  if (id && !original) return <p className="state">Loading…</p>;
  if (original && !canModify(original, user)) {
    return <p className="state">Only the author or an admin can edit this decision.</p>;
  }

  const locked = original?.status === 'superseded'; // only tags can change then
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
      else saved = await updateDecision(id, locked ? { tags: form.tags } : toBody(form));
      showToast(id ? 'Decision updated' : 'Decision recorded');
      navigate(`/decisions/${saved._id}`);
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
      setBusy(false);
    }
  };

  const cancelTo = id ? `/decisions/${id}` : '/';

  return (
    <>
      <Link to={cancelTo} className="muted">
        <Icon name="arrow_back" /> Back
      </Link>
      <h1>{id ? 'Edit decision' : 'New decision'}</h1>

      <form className="columns" onSubmit={handleSubmit} noValidate>
        <div className="stack">
          {formError && (
            <div className="alert" role="alert">
              {formError}
              {Object.values(errors).map((message, i) => (
                <div key={i}>• {message}</div>
              ))}
            </div>
          )}
          {locked && <p className="marker">This decision is superseded. Only its tags can change.</p>}

          <section className="panel stack">
            <Field label="Title" error={errors.title}>
              <input disabled={locked} value={form.title} placeholder="Why we chose…" onChange={(e) => setField('title', e.target.value)} />
            </Field>
            <Field label="Context" error={errors.context}>
              <textarea rows="4" disabled={locked} value={form.context} placeholder="Problem and constraints…" onChange={(e) => setField('context', e.target.value)} />
            </Field>
          </section>

          <OptionRows options={form.options} errors={errors} disabled={locked} onChange={(options) => setField('options', options)} />

          <section className="panel stack">
            <Field label="Decision" error={errors.decision}>
              <input disabled={locked} value={form.decision} placeholder="Chosen option" onChange={(e) => setField('decision', e.target.value)} />
            </Field>
            <Field label="Rationale" error={errors.rationale}>
              <textarea rows="4" disabled={locked} value={form.rationale} placeholder="Why this won…" onChange={(e) => setField('rationale', e.target.value)} />
            </Field>
          </section>
        </div>

        <aside className="panel stack">
          <span className="label">Tags</span>
          <TagsInput tags={form.tags} onChange={(tags) => setField('tags', tags)} />
          {errors.tags && <span className="field-error">{errors.tags}</span>}
          <button className="btn btn-primary" disabled={busy}>
            <Icon name="send" /> {busy ? 'Saving…' : id ? 'Save changes' : 'Record decision'}
          </button>
          <Link className="btn" to={cancelTo}>
            <Icon name="close" /> Cancel
          </Link>
        </aside>
      </form>
    </>
  );
}
