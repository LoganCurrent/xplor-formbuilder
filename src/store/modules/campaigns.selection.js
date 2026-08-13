/**
 * Pure helpers for “current page” selection in campaign HQ sync tables.
 *
 * Used by {@link CampaignSyncedBulk.vue} computed props (`isAllSelected`,
 * `hasAnySelection`). Pass the table row list (`state.pageAccounts`) plus
 * `selectedAccounts` from Vuex — there are no `campaigns/isAllSelected` or
 * `hasAnySelection` store getters; duplicating that in Vuex was misleading
 * because selection flags must match the same rows as the table.
 */

export function isEveryRowSelected(rows, selectedAccounts) {
  if (!rows?.length) return false;
  return rows.every((row) => selectedAccounts?.[row.account_id] == true);
}

/**
 * At least one row on this page is selected, but not every row (header indeterminate).
 */
export function hasPartialPageSelection(rows, selectedAccounts) {
  if (!rows?.length) return false;
  if (isEveryRowSelected(rows, selectedAccounts)) return false;
  return rows.some((row) => selectedAccounts?.[row.account_id]);
}
