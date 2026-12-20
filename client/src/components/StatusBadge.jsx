import Icon from './Icon';

// Colour comes from the CSS class. Icon and text mean it never relies on colour alone.
const ICONS = {
  proposed: 'radio_button_unchecked',
  accepted: 'check_circle',
  rejected: 'cancel',
  superseded: 'swap_horiz',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`badge badge-${status}`}>
      <Icon name={ICONS[status]} /> {status}
    </span>
  );
}
