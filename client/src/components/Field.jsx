// A label, its input and the error message under it
export default function Field({ label, error, children }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      {children}
      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}
