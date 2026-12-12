import { formatStatus } from '../utils/formatters';

export function StatusBadge({ status }) {
  return (
    <span className={`badge badge-${status}`}>
      <span className="badge-dot" aria-hidden="true" />
      {formatStatus(status)}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  return (
    <span className={`badge badge-${severity}`}>
      {severity}
    </span>
  );
}
