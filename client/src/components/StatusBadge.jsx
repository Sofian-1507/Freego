import { Icon } from './ui';

// Each status has its own icon and label, so it never relies on colour alone
const STYLES = {
  proposed: ['bg-accent-container text-on-accent-container', 'radio_button_unchecked', 'Proposed'],
  accepted: ['bg-light-inverse-surface text-light-inverse-on-surface', 'check_circle', 'Accepted'],
  rejected: ['bg-light-error-container text-light-on-error-container', 'cancel', 'Rejected'],
  superseded: ['bg-light-surface-container-highest text-light-on-surface-variant', 'swap_horiz', 'Superseded'],
};

export default function StatusBadge({ status }) {
  const [colors, icon, label] = STYLES[status];
  return (
    <span role="status" className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs ${colors} rounded-sm`}>
      <Icon name={icon} className="text-[14px]" />
      <span className="font-mono text-mono-sm uppercase">{label}</span>
    </span>
  );
}
