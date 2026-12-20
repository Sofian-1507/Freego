// Class strings copied from the Stitch templates, so every page uses them unchanged
export const BTN_ICON_EDIT =
  'inline-flex items-center justify-center w-9 h-9 bg-light-surface-container-highest text-light-on-surface rounded hover:bg-light-surface-dim transition-colors duration-state-change';
export const BTN_ICON_DELETE =
  'inline-flex items-center justify-center w-9 h-9 bg-light-error-container text-light-on-error-container rounded hover:bg-light-error hover:text-light-on-error transition-colors duration-state-change';
export const INPUT =
  'w-full px-gutter-md py-gutter-sm bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-on-surface-variant border-0 rounded font-body text-body-md focus:ring-2 focus:ring-accent';
export const FIELD_LABEL = 'inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface';
export const FEEDBACK =
  'font-mono text-mono-sm text-on-accent-container bg-accent-container px-gutter-sm py-gutter-xs rounded-sm';
export const ERROR_TEXT = 'font-body text-body-md text-light-error';
export const BTN_PRIMARY =
  'w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-accent text-on-accent rounded transition-colors duration-state-change ease-state-change hover:bg-light-inverse-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent';
export const PANEL = 'p-gutter-lg bg-light-surface-container-low rounded flex flex-col gap-gutter-lg';

export function Icon({ name, className = '' }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden="true">
      {name}
    </span>
  );
}

// Loading, error and not-found messages, styled like the template's empty state
export function State({ children, ...rest }) {
  return (
    <div className="p-section bg-light-surface-container-low rounded flex flex-col items-center text-center gap-gutter-md font-body text-body-md text-light-on-surface-variant" {...rest}>
      {children}
    </div>
  );
}
