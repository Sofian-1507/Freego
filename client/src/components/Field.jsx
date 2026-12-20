// A label, its input and the error message under it
export default function Field({ label, error, children }) {
  return (
    <label className="flex flex-col gap-gutter-xs">
      <span className="font-label text-label-sm text-light-on-surface">{label}</span>
      {children}
      {error && (
        <span className="font-body text-body-md text-light-error" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}
