/** Permission gates for archiving forms/waivers and viewing the Archived tab. */

interface ArchivePermissionStore {
  getters: {
    featureFlags?: { archiveWaiver?: boolean } | null;
    isHQ?: boolean;
  };
  state: {
    user?: { is_hq_admin?: boolean; is_super?: boolean } | null;
  };
}

interface ArchivableForm {
  parent_form_id?: number | null;
}

interface DeletableForm {
  deleted_at?: string | null;
}

function hasElevatedArchiveRole(store: ArchivePermissionStore): boolean {
  return Boolean(
    store.getters.isHQ ||
    store.state.user?.is_hq_admin ||
    store.state.user?.is_super
  );
}

/**
 * Whether the Archived tab (side-nav item) should be visible. Any user on any
 * account may view archived forms/waivers once the feature is enabled; access is
 * no longer restricted to HQ accounts, HQ admins, or super admins.
 */
export function canAccessArchivedForms(store: ArchivePermissionStore): boolean {
  return Boolean(store.getters.featureFlags?.archiveWaiver);
}

/**
 * Whether the current user may archive/unarchive a specific form/waiver.
 * Locally owned items can be managed by any user, but HQ items synced into a
 * child account (identified by `parent_form_id`) require an elevated role
 * (HQ account, HQ admin, or super admin).
 */
export function canArchiveForm(
  store: ArchivePermissionStore,
  form: ArchivableForm | null | undefined
): boolean {
  if (!store.getters.featureFlags?.archiveWaiver) {
    return false;
  }

  const isHqSyncedItem = Boolean(form?.parent_form_id);
  if (!isHqSyncedItem) {
    return true;
  }

  return hasElevatedArchiveRole(store);
}

/**
 * Whether the current user may delete a specific form/waiver. Already archived
 * items (identified by `deleted_at`) cannot be deleted again — archiving is a
 * soft delete and archived records must remain stored and accessible. When
 * archiving is enabled, HQ items synced into a child account (identified by
 * `parent_form_id`) are managed from HQ via archive/unarchive and must not be
 * deleted on the child account.
 */
export function canDeleteForm(
  store: ArchivePermissionStore,
  form: (ArchivableForm & DeletableForm) | null | undefined
): boolean {
  if (form?.deleted_at) {
    return false;
  }

  if (store.getters.featureFlags?.archiveWaiver && form?.parent_form_id) {
    return false;
  }

  return true;
}
