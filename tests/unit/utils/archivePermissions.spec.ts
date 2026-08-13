import {
  canAccessArchivedForms,
  canArchiveForm,
  canDeleteForm,
} from '@/utils/archivePermissions';

const buildStore = ({
  archiveWaiver = false,
  isHQ = false,
  isHqAdmin = false,
  isSuper = false,
}: {
  archiveWaiver?: boolean;
  isHQ?: boolean;
  isHqAdmin?: boolean;
  isSuper?: boolean;
} = {}) => ({
  getters: {
    featureFlags: { archiveWaiver },
    isHQ,
  },
  state: {
    user: { is_hq_admin: isHqAdmin, is_super: isSuper },
  },
});

describe('archivePermissions', () => {
  describe('canAccessArchivedForms', () => {
    it('is false when the archiveWaiver feature flag is off', () => {
      expect(
        canAccessArchivedForms(
          buildStore({ archiveWaiver: false, isSuper: true })
        )
      ).toBe(false);
    });

    it('is true for any user once the feature flag is on', () => {
      expect(
        canAccessArchivedForms(
          buildStore({
            archiveWaiver: true,
            isHQ: false,
            isHqAdmin: false,
            isSuper: false,
          })
        )
      ).toBe(true);
    });
  });

  describe('canArchiveForm', () => {
    it('is false when the archiveWaiver feature flag is off', () => {
      expect(
        canArchiveForm(buildStore({ archiveWaiver: false, isSuper: true }), {
          parent_form_id: null,
        })
      ).toBe(false);
    });

    it('allows any user to archive a locally owned form', () => {
      const store = buildStore({ archiveWaiver: true });
      expect(canArchiveForm(store, { parent_form_id: null })).toBe(true);
      expect(canArchiveForm(store, undefined)).toBe(true);
    });

    it('blocks archiving an HQ synced item for a child user without an elevated role', () => {
      expect(
        canArchiveForm(buildStore({ archiveWaiver: true }), {
          parent_form_id: 12345,
        })
      ).toBe(false);
    });

    it('allows archiving an HQ synced item for HQ accounts, HQ admins, and super admins', () => {
      const hqItem = { parent_form_id: 12345 };
      expect(
        canArchiveForm(buildStore({ archiveWaiver: true, isHQ: true }), hqItem)
      ).toBe(true);
      expect(
        canArchiveForm(
          buildStore({ archiveWaiver: true, isHqAdmin: true }),
          hqItem
        )
      ).toBe(true);
      expect(
        canArchiveForm(
          buildStore({ archiveWaiver: true, isSuper: true }),
          hqItem
        )
      ).toBe(true);
    });
  });

  describe('canDeleteForm', () => {
    it('allows deleting a locally owned form that is not archived', () => {
      const store = buildStore({ archiveWaiver: true });
      expect(
        canDeleteForm(store, { deleted_at: null, parent_form_id: null })
      ).toBe(true);
      expect(canDeleteForm(store, undefined)).toBe(true);
    });

    it('blocks deleting an already archived form', () => {
      expect(
        canDeleteForm(buildStore({ archiveWaiver: true }), {
          deleted_at: '2024-01-01T00:00:00Z',
        })
      ).toBe(false);
    });

    it('blocks deleting a non-deleted HQ synced item when archiving is enabled', () => {
      expect(
        canDeleteForm(buildStore({ archiveWaiver: true }), {
          deleted_at: null,
          parent_form_id: 12345,
        })
      ).toBe(false);
    });

    it('allows deleting a non-deleted HQ synced item when archiving is disabled', () => {
      expect(
        canDeleteForm(buildStore({ archiveWaiver: false }), {
          deleted_at: null,
          parent_form_id: 12345,
        })
      ).toBe(true);
    });
  });
});
