const TIMELINE_FILTERS = [
  {
    id: 1,
    label: 'Automation Activity',
    value: 'automation_activity',
    types: [
      'campaign',
      'sms',
      'form',
      'webhook',
      'remail',
      'unsubscribe',
      'rsms',
      'index',
    ],
  },
  {
    id: 2,
    label: 'Purchase and Product Usages',
    value: 'purchases',
    types: [
      'purchase',
      'membership',
      'order',
      'membership_instance',
      'credit_transaction',
    ],
  },
  {
    id: 3,
    label: 'Reservations',
    value: 'reservations',
    types: ['visit', 'reservation'],
  },
  { id: 4, label: 'Notes', value: 'notes', types: ['note'] },
  {
    id: 5,
    label: 'Emails',
    value: 'direct_emails',
    types: ['email', 'one_off'],
  },
  {
    id: 6,
    label: 'Call Reminders',
    value: 'phone_call_reminders',
    types: ['call_reminders'],
  },
  { id: 7, label: 'Tasks', value: 'tasks', types: ['tasks'] },
];
export default TIMELINE_FILTERS;
