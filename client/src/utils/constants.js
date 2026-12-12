export const DEFAULT_CENTER = {
  lat: 13.0358,
  lng: 77.597,
  label: 'North Campus / Hebbal, Bengaluru',
};

export const CATEGORIES = [
  { value: 'streetlight', label: 'Streetlight' },
  { value: 'water_outage', label: 'Water Outage' },
  { value: 'pothole', label: 'Pothole & Road' },
  { value: 'drainage', label: 'Drainage' },
  { value: 'electrical', label: 'Electrical' },
  { value: 'hostel_maintenance', label: 'Hostel Maintenance' },
  { value: 'waste', label: 'Waste & Sanitation' },
  { value: 'other', label: 'Other Infra' },
];

export const SEVERITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

export const STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'acknowledged', label: 'Acknowledged' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'rejected', label: 'Rejected' },
];

export const ZONES = [
  'North Campus',
  'South Campus',
  'Hostel Block A',
  'Hostel Block B',
  'Main Gate',
  'Indiranagar 100ft Rd',
  'Hebbal Outer Ring',
];

export const ALLOWED_TRANSITIONS = {
  open: ['acknowledged', 'in_progress', 'rejected'],
  acknowledged: ['in_progress', 'rejected'],
  in_progress: ['resolved', 'rejected'],
  resolved: ['open'],
  rejected: ['open'],
};

export const STATUS_COLORS = {
  open: '#ef99a7',
  acknowledged: '#38bdf8',
  in_progress: '#e4bb6e',
  resolved: '#6acfa7',
  rejected: '#939da9',
};
