// The DecisionLog mark. The same drawing is used in the navigation bar and on the sign-in pages.
export default function LogoMark({ className = '', size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <rect x="2" y="2" width="20" height="20" rx="2" fill="#323235" />
      <rect x="6" y="7" width="7" height="3" fill="#FCF8F9" />
      <rect x="6" y="13" width="12" height="4" fill="#1E40AF" />
    </svg>
  );
}
