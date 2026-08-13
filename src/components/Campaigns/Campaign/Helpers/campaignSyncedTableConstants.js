export const SYNC_OPTIONS = [
  {
    label: 'Rules and Content',
    value: 'rules_and_content',
    id: 1,
  },
  {
    label: 'Entry Rules Only',
    value: 'entry_rules_only',
    id: 2,
    disabled: true,
  },
  {
    label: 'Exit Rules Only',
    value: 'exit_rules_only',
    id: 3,
    disabled: true,
  },
  {
    label: 'Content Only',
    value: 'content_only',
    id: 4,
  },
];

export const ACCESS_TYPES = [
  {
    label: 'View only',
    value: 'sync_lock',
    id: 1,
  },
  {
    label: 'Rules only',
    value: 'rules_only',
    id: 2,
  },
  {
    label: 'Content Only',
    value: 'sync_unlock',
    id: 3,
  },
  {
    label: 'Full Edit Access',
    value: 'standard',
    id: 4,
  },
];

export const RULE_STATUSES = [
  {
    label: 'Set Rules and Content live',
    value: 'rules_and_content',
    id: 1,
  },
  {
    label: 'Set Rules live',
    value: 'rules',
    id: 2,
  },
  {
    label: 'Set Content live',
    value: 'content',
    id: 3,
  },
];

export const CONTENT_STATUSES = [
  {
    label: 'Pause Rules and Content',
    value: 'rules_and_content',
    id: 1,
  },
  {
    label: 'Pause Content only',
    value: 'content',
    id: 2,
  },
];

export const DROPDOWN_CONFIGS = [
  {
    placeholder: 'Sync Options',
    modelKey: 'sync_filter',
    options: SYNC_OPTIONS,
  },
  {
    placeholder: 'Change Access',
    modelKey: 'access_filter',
    options: ACCESS_TYPES,
  },
  {
    placeholder: 'Set Live',
    modelKey: 'rule_status_filter',
    options: RULE_STATUSES,
  },
  {
    placeholder: 'Pause',
    modelKey: 'content_status_filter',
    options: CONTENT_STATUSES,
  },
];
