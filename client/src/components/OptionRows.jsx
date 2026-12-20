import Field from './Field';
import Icon from './Icon';

// React needs a stable key per row. Using the index would mix rows up after a removal.
let nextKey = 0;
export const newOption = (option = {}) => ({
  key: nextKey++,
  name: option.name || '',
  pros: (option.pros || []).join('\n'), // one per line in the textarea
  cons: (option.cons || []).join('\n'),
});

export default function OptionRows({ options, errors, disabled, onChange }) {
  const updateRow = (key, field, value) =>
    onChange(options.map((o) => (o.key === key ? { ...o, [field]: value } : o)));

  return (
    <section className="panel stack">
      <div className="row between">
        <h2>
          <Icon name="compare_arrows" /> Options
        </h2>
        <button type="button" className="btn btn-small" disabled={disabled} onClick={() => onChange([...options, newOption()])}>
          <Icon name="add" /> Option
        </button>
      </div>
      {errors.options && <span className="field-error" role="alert">{errors.options}</span>}

      {options.map((option, index) => (
        <div key={option.key} className="panel final stack">
          <div className="row between">
            <span className="mono muted">{String(index + 1).padStart(2, '0')}</span>
            {/* The server needs at least 2 options */}
            <button
              type="button"
              className="btn btn-small"
              disabled={disabled || options.length <= 2}
              onClick={() => onChange(options.filter((o) => o.key !== option.key))}
              aria-label={`Remove option ${index + 1}`}
            >
              <Icon name="delete" />
            </button>
          </div>
          {/* "options[0].name" is the same field name the server uses in its errors */}
          <Field label="Name" error={errors[`options[${index}].name`]}>
            <input disabled={disabled} value={option.name} onChange={(e) => updateRow(option.key, 'name', e.target.value)} />
          </Field>
          <div className="two">
            <Field label="Pros (one per line)">
              <textarea rows="3" disabled={disabled} value={option.pros} onChange={(e) => updateRow(option.key, 'pros', e.target.value)} />
            </Field>
            <Field label="Cons (one per line)">
              <textarea rows="3" disabled={disabled} value={option.cons} onChange={(e) => updateRow(option.key, 'cons', e.target.value)} />
            </Field>
          </div>
        </div>
      ))}
    </section>
  );
}
