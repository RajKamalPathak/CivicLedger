import { formatCategory, formatCoords, formatStatus } from './formatters';

function escapeCsv(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function exportIssuesToCsv(issues, filename = 'civicledger-export.csv') {
  const headers = [
    'Ticket Code',
    'Title',
    'Category',
    'Severity',
    'Status',
    'Zone',
    'Address',
    'Coordinates (Lat, Lng)',
    'Upvotes',
    'Duplicates Merged',
    'Created At',
    'Resolved At',
  ];

  const rows = issues.map((issue) => [
    issue.ticketCode,
    issue.title,
    formatCategory(issue.category),
    issue.severity,
    formatStatus(issue.status),
    issue.zone,
    issue.addressLabel,
    formatCoords(issue.location?.coordinates),
    issue.upvoteCount,
    issue.duplicateReportsCount || 0,
    issue.createdAt ? new Date(issue.createdAt).toISOString() : '',
    issue.resolvedAt ? new Date(issue.resolvedAt).toISOString() : '',
  ]);

  const csvContent = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) => r.map(escapeCsv).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
