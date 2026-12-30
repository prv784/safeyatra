module.exports = {
  CATEGORIES: ['theft', 'medical', 'accident', 'lost_person', 'unsafe_location', 'other'],
  // Categories that also trigger an email to administrators.
  EMERGENCY_CATEGORIES: ['medical', 'accident', 'lost_person'],
  CATEGORY_LABELS: {
    theft: 'Theft or robbery',
    medical: 'Medical emergency',
    accident: 'Accident',
    lost_person: 'Lost person',
    unsafe_location: 'Unsafe location',
    other: 'Other emergency',
  },
  INCIDENT_STATUSES: ['Pending', 'Under Review', 'Assigned', 'Resolved'],
  SOS_STATUSES: ['Active', 'Acknowledged', 'Resolved', 'Cancelled'],
  TEAM_TYPES: ['police', 'medical', 'fire', 'rescue', 'general'],
};
