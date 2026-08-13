import { createApp, defineComponent } from 'vue';
import apolloConfirmPlugin, {
  confirmStore,
  openConfirm,
  rejectConfirm,
  resolveConfirm,
} from '@/utils/apollo-confirm-plugin';

const TestHost = defineComponent({ template: '<div />' });

describe('apollo-confirm-plugin', () => {
  describe('openConfirm', () => {
    it('opens modal with defaults and resolves on confirm', async () => {
      const promise = openConfirm('Delete this?', 'Are you sure?');

      expect(confirmStore.state.visible).toBe(true);
      expect(confirmStore.state.message).toBe('Delete this?');
      expect(confirmStore.state.title).toBe('Are you sure?');
      expect(confirmStore.state.confirmText).toBe('Continue');
      expect(confirmStore.state.cancelText).toBe('Cancel');
      expect(confirmStore.state.verification).toBeNull();
      expect(confirmStore.state.type).toBeNull();

      resolveConfirm();
      await expect(promise).resolves.toBeUndefined();
      expect(confirmStore.state.visible).toBe(false);
      expect(confirmStore.state.verification).toBeNull();
      expect(confirmStore.state.type).toBeNull();
    });

    it('uses default title when title is omitted', async () => {
      const promise = openConfirm('Only message');
      expect(confirmStore.state.title).toBe('Confirm');
      rejectConfirm();
      await expect(promise).rejects.toBeUndefined();
    });

    it('applies custom options', async () => {
      const promise = openConfirm('msg', 'Title', {
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
        verification: 'delete',
        type: 'warning',
      });

      expect(confirmStore.state.confirmText).toBe('Yes');
      expect(confirmStore.state.cancelText).toBe('No');
      expect(confirmStore.state.verification).toBe('delete');
      expect(confirmStore.state.type).toBe('warning');
      rejectConfirm();
      await expect(promise).rejects.toBeUndefined();
    });

    it('rejects prior promise when opened again while pending', async () => {
      const first = openConfirm('first');
      const second = openConfirm('second', 'Second');

      await expect(first).rejects.toThrow('Confirm already open');
      expect(confirmStore.state.message).toBe('second');

      resolveConfirm();
      await expect(second).resolves.toBeUndefined();
    });
  });

  describe('rejectConfirm', () => {
    it('rejects pending promise and hides modal', async () => {
      const promise = openConfirm('Cancel me?');

      rejectConfirm();
      await expect(promise).rejects.toBeUndefined();
      expect(confirmStore.state.visible).toBe(false);
      expect(confirmStore.state.verification).toBeNull();
      expect(confirmStore.state.type).toBeNull();
    });

    it('clears state when no pending promise', () => {
      confirmStore.state.visible = true;
      confirmStore.state.verification = 'delete';
      confirmStore.state.type = 'warning';

      rejectConfirm();

      expect(confirmStore.state.visible).toBe(false);
      expect(confirmStore.state.verification).toBeNull();
      expect(confirmStore.state.type).toBeNull();
    });
  });

  describe('resolveConfirm', () => {
    it('clears state when no pending promise', () => {
      confirmStore.state.visible = true;
      confirmStore.state.verification = 'delete';
      confirmStore.state.type = 'warning';

      resolveConfirm();

      expect(confirmStore.state.visible).toBe(false);
      expect(confirmStore.state.verification).toBeNull();
      expect(confirmStore.state.type).toBeNull();
    });
  });

  describe('confirmStore', () => {
    it('exposes state and action helpers', () => {
      expect(confirmStore.open).toBe(openConfirm);
      expect(confirmStore.resolve).toBe(resolveConfirm);
      expect(confirmStore.reject).toBe(rejectConfirm);
      expect(confirmStore.state).toBeDefined();
    });
  });

  describe('install', () => {
    it('registers $confirm on globalProperties', async () => {
      const app = createApp(TestHost);
      app.use(apolloConfirmPlugin);

      expect(typeof app.config.globalProperties.$confirm).toBe('function');

      const promise = app.config.globalProperties.$confirm(
        'via plugin',
        'Confirm title',
        { confirmButtonText: 'OK' }
      );

      expect(confirmStore.state.message).toBe('via plugin');
      expect(confirmStore.state.confirmText).toBe('OK');

      resolveConfirm();
      await expect(promise).resolves.toBeUndefined();
    });
  });
});
