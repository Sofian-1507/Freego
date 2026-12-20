// A Material Symbols icon. It is decoration only, so screen readers skip it.
export default function Icon({ name }) {
  return (
    <span className="icon" aria-hidden="true">
      {name}
    </span>
  );
}
