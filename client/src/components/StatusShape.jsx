import { STATUS } from '../utils/timelineOption';

// The same shapes as the chart's nodes, for the legend, counts and list
export default function StatusShape({ status }) {
  const { symbol, color, hollow } = STATUS[status];
  const paint = hollow ? { fill: 'none', stroke: color, strokeWidth: 1.5 } : { fill: color };

  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
      {symbol === 'circle' && <circle cx="6" cy="6" r="5" {...paint} />}
      {symbol === 'diamond' && <path d="M6 0 12 6 6 12 0 6Z" {...paint} />}
      {symbol === 'rect' && <rect x="1" y="1" width="10" height="10" {...paint} />}
    </svg>
  );
}
