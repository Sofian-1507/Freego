import { LIMITS } from '../utils/limits';
import { ERROR_TEXT, Icon, INPUT } from './ui';

// React needs a stable key per row. Using the index would mix rows up after a removal.
let nextKey = 0;
export const newOption = (option = {}) => ({
  key: nextKey++,
  name: option.name || '',
  pros: (option.pros || []).join('\n'), // one per line in the textarea
  cons: (option.cons || []).join('\n'),
});

// Just a name for each option. Pros and cons are there if you want them, but folded away.
export default function OptionRows({ options, errors, disabled, onChange }) {
  const updateRow = (key, field, value) =>
    onChange(options.map((o) => (o.key === key ? { ...o, [field]: value } : o)));

  return (
    <div className="flex flex-col gap-gutter-sm">
      <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface">
        <Icon name="compare_arrows" className="text-[14px]" />
        Options you are choosing between
      </span>
      {errors.options && <span className={ERROR_TEXT} role="alert">{errors.options}</span>}

      {options.map((option, index) => (
        <div key={option.key} className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span className="font-mono text-mono-sm text-light-on-surface-variant w-5">{index + 1}</span>
            <input
              disabled={disabled}
              maxLength={LIMITS.OPTION_NAME_MAX}
              value={option.name}
              onChange={(e) => updateRow(option.key, 'name', e.target.value)}
              placeholder={index === 0 ? 'First option' : index === 1 ? 'Second option' : 'Another option'}
              aria-label={`Option ${index + 1} name`}
              className={INPUT}
            />
            {/* The server needs at least 2 options */}
            {options.length > 2 && (
              <button type="button" disabled={disabled} onClick={() => onChange(options.filter((o) => o.key !== option.key))} aria-label={`Remove option ${index + 1}`} title="Remove" className="inline-flex items-center justify-center w-8 h-8 shrink-0 rounded text-light-on-surface-variant hover:text-light-error transition-colors duration-state-change">
                <Icon name="close" className="text-[18px]" />
              </button>
            )}
          </div>
          {/* "options[0].name" is the same field name the server uses in its errors */}
          {errors[`options[${index}].name`] && <span className={`${ERROR_TEXT} pl-7`} role="alert">{errors[`options[${index}].name`]}</span>}
          <details open={Boolean(option.pros || option.cons)} className="pl-7">
            <summary className="cursor-pointer font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface">Pros and cons (optional)</summary>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm pt-gutter-sm">
              <textarea rows="2" disabled={disabled} value={option.pros} onChange={(e) => updateRow(option.key, 'pros', e.target.value)} placeholder="Pros, one per line" aria-label={`Option ${index + 1} pros`} className={INPUT} />
              <textarea rows="2" disabled={disabled} value={option.cons} onChange={(e) => updateRow(option.key, 'cons', e.target.value)} placeholder="Cons, one per line" aria-label={`Option ${index + 1} cons`} className={INPUT} />
            </div>
            {['pros', 'cons'].map((key) => errors[`options[${index}].${key}`] && (
              <span key={key} className={`${ERROR_TEXT} block pt-gutter-xs`} role="alert">{errors[`options[${index}].${key}`]}</span>
            ))}
          </details>
        </div>
      ))}

      <button type="button" disabled={disabled || options.length >= LIMITS.OPTIONS_MAX} onClick={() => onChange([...options, newOption()])} className="self-start inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-light-surface-container-highest text-light-on-surface rounded font-label text-label-sm hover:bg-light-surface-dim transition-colors duration-state-change">
        <Icon name="add" className="text-[16px]" />
        <span>Add option</span>
      </button>
      {options.length >= LIMITS.OPTIONS_MAX && (
        <span className="font-mono text-mono-sm text-light-on-surface-variant">At most {LIMITS.OPTIONS_MAX} options.</span>
      )}
    </div>
  );
}
