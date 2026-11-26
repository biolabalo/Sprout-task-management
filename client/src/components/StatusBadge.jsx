import { STATUS_STYLE_CLASS } from '../constants/taskStatuses.js';
import { StatusIcon } from './Icons.jsx';

export function StatusBadge({ status }) {
  const variantClass = STATUS_STYLE_CLASS[status] || STATUS_STYLE_CLASS.Pending;

  return (
    <span className={`status-badge ${variantClass}`}>
      <StatusIcon status={status} size={13} />
      <span>{status}</span>
    </span>
  );
}
