import { ERROR_TEXT, Icon, INPUT } from './ui';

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
    <section className="p-gutter-lg bg-light-surface-container-low rounded flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-md">
        <h2 className="inline-flex items-center gap-gutter-xs font-headline text-headline-md text-light-on-surface">
          <Icon name="compare_arrows" className="text-[20px] text-light-on-surface-variant" />
          Options
        </h2>
        <button type="button" disabled={disabled} onClick={() => onChange([...options, newOption()])} className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-light-surface-container-highest text-light-on-surface rounded font-label text-label-sm hover:bg-light-surface-dim transition-colors duration-state-change">
          <Icon name="add" className="text-[16px]" />
          <span>Option</span>
        </button>
      </div>
      {errors.options && <span className={ERROR_TEXT} role="alert">{errors.options}</span>}

      <div className="flex flex-col gap-gutter-md">
        {options.map((option, index) => (
          <div key={option.key} className="p-gutter-md bg-light-surface-container rounded flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-mono text-mono-sm text-light-on-surface-variant">{String(index + 1).padStart(2, '0')}</span>
              {/* The server needs at least 2 options */}
              {options.length > 2 && (
                <button type="button" disabled={disabled} onClick={() => onChange(options.filter((o) => o.key !== option.key))} aria-label={`Remove option ${index + 1}`} title="Remove" className="inline-flex items-center justify-center w-7 h-7 rounded text-light-on-surface-variant hover:text-light-error transition-colors duration-state-change">
                  <Icon name="delete" className="text-[16px]" />
                </button>
              )}
            </div>
            <input disabled={disabled} value={option.name} onChange={(e) => updateRow(option.key, 'name', e.target.value)} placeholder="Option name" aria-label={`Option ${index + 1} name`} className={INPUT} />
            {/* "options[0].name" is the same field name the server uses in its errors */}
            {errors[`options[${index}].name`] && <span className={ERROR_TEXT} role="alert">{errors[`options[${index}].name`]}</span>}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <textarea rows="2" disabled={disabled} value={option.pros} onChange={(e) => updateRow(option.key, 'pros', e.target.value)} placeholder="Pros" aria-label={`Option ${index + 1} pros, one per line`} className={INPUT} />
              <textarea rows="2" disabled={disabled} value={option.cons} onChange={(e) => updateRow(option.key, 'cons', e.target.value)} placeholder="Cons" aria-label={`Option ${index + 1} cons, one per line`} className={INPUT} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
