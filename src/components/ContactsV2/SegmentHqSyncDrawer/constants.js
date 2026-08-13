export const SEARCH_DEBOUNCE_MS = 300;

/** Creates missing segments/groups on children and updates existing ones. */
export const DEFAULT_SYNC_TYPE = 'update_existing';

export const SYNCED_BADGE_TOOLTIPS = {
  segment: 'This segment is synced to the child account',
  segment_group: 'This segment group is synced to the child account',
};

export const SYNC_CHILD_ACCOUNTS_MENU_LABELS = {
  legacy: 'Sync to all Child Accounts',
  selective: 'Sync to Child Accounts',
};

export function getSyncChildAccountsMenuLabel(selectiveHqSegmentSync) {
  return selectiveHqSegmentSync
    ? SYNC_CHILD_ACCOUNTS_MENU_LABELS.selective
    : SYNC_CHILD_ACCOUNTS_MENU_LABELS.legacy;
}
