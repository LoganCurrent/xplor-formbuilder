import { campaignsModule } from '@/store/modules/campaigns';

const { mutations, getters, actions } = campaignsModule;

const account = (id, overrides = {}) => ({
  account_id: id,
  name: `Account ${id}`,
  ...overrides,
});

const baseState = (overrides = {}) => ({
  syncStatus: {},
  syncHistory: {},
  permissions: {},
  selectedAccounts: {},
  lastSelectedSyncOption: null,
  pageAccounts: [],
  allLoadedAccounts: [],
  hideButtons: false,
  ...overrides,
});

describe('store/modules/campaigns.js', () => {
  describe('mutations', () => {
    it('SELECT_ACCOUNT marks an account as selected', () => {
      const state = baseState();
      mutations.SELECT_ACCOUNT(state, 42);
      expect(state.selectedAccounts[42]).toBe(true);
    });

    it('DESELECT_ACCOUNT marks an account as deselected', () => {
      const state = baseState({ selectedAccounts: { 42: true } });
      mutations.DESELECT_ACCOUNT(state, 42);
      expect(state.selectedAccounts[42]).toBe(false);
    });

    it('SELECT_ALL_ACCOUNTS selects every loaded account', () => {
      const state = baseState({
        allLoadedAccounts: [account(1), account(2)],
      });
      mutations.SELECT_ALL_ACCOUNTS(state);
      expect(state.selectedAccounts).toEqual({ 1: true, 2: true });
    });

    it('SELECT_PAGE_ACCOUNTS selects only current page accounts', () => {
      const state = baseState({
        pageAccounts: [account(3), account(4)],
        allLoadedAccounts: [account(1), account(2), account(3), account(4)],
      });
      mutations.SELECT_PAGE_ACCOUNTS(state);
      expect(state.selectedAccounts).toEqual({ 3: true, 4: true });
    });

    it('DESELECT_ALL_ACCOUNTS clears all selections', () => {
      const state = baseState({ selectedAccounts: { 1: true, 2: true } });
      mutations.DESELECT_ALL_ACCOUNTS(state);
      expect(state.selectedAccounts).toEqual({});
    });

    it('SET_ACCOUNTS replaces allLoadedAccounts', () => {
      const state = baseState({ allLoadedAccounts: [account(1)] });
      const next = [account(2), account(3)];
      mutations.SET_ACCOUNTS(state, next);
      expect(state.allLoadedAccounts).toBe(next);
    });

    it('SET_PAGE_ACCOUNTS updates page accounts and merges into allLoadedAccounts', () => {
      const existing = account(1, { name: 'Old Name' });
      const updated = account(1, { name: 'New Name' });
      const added = account(2);
      const state = baseState({
        pageAccounts: [existing],
        allLoadedAccounts: [existing],
      });

      mutations.SET_PAGE_ACCOUNTS(state, [updated, added]);

      expect(state.pageAccounts).toEqual([updated, added]);
      expect(state.allLoadedAccounts).toEqual([updated, added]);
    });

    it('CLEAR_ACCOUNTS clears page and loaded accounts', () => {
      const state = baseState({
        pageAccounts: [account(1)],
        allLoadedAccounts: [account(1), account(2)],
      });
      mutations.CLEAR_ACCOUNTS(state);
      expect(state.pageAccounts).toEqual([]);
      expect(state.allLoadedAccounts).toEqual([]);
    });

    it('SET_LAST_SELECTED_SYNC_OPTION stores the sync option', () => {
      const state = baseState();
      mutations.SET_LAST_SELECTED_SYNC_OPTION(state, 'sync-all');
      expect(state.lastSelectedSyncOption).toBe('sync-all');
    });

    it('SET_HIDE_BUTTONS stores the hideButtons flag', () => {
      const state = baseState();
      mutations.SET_HIDE_BUTTONS(state, true);
      expect(state.hideButtons).toBe(true);
    });
  });

  describe('getters', () => {
    it('selectedAccounts returns the selectedAccounts map', () => {
      const state = baseState({ selectedAccounts: { 1: true } });
      expect(getters.selectedAccounts(state)).toEqual({ 1: true });
    });

    it('hideButtons returns the hideButtons flag', () => {
      const state = baseState({ hideButtons: true });
      expect(getters.hideButtons(state)).toBe(true);
    });

    it('isAccountSelected returns whether an account is selected', () => {
      const state = baseState({ selectedAccounts: { 1: true, 2: false } });
      expect(getters.isAccountSelected(state)(1)).toBe(true);
      expect(getters.isAccountSelected(state)(2)).toBe(false);
      expect(getters.isAccountSelected(state)(3)).toBe(false);
    });

    it('selectedAccountsCount counts only truthy selections', () => {
      const state = baseState({
        selectedAccounts: { 1: true, 2: false, 3: true },
      });
      expect(getters.selectedAccountsCount(state)).toBe(2);
    });

    it('lastSelectedSyncOption returns the stored sync option', () => {
      const state = baseState({ lastSelectedSyncOption: 'sync-page' });
      expect(getters.lastSelectedSyncOption(state)).toBe('sync-page');
    });
  });

  describe('actions', () => {
    let commit;

    beforeEach(() => {
      commit = jest.fn();
    });

    it('setAccounts commits SET_ACCOUNTS', () => {
      const accounts = [account(1)];
      actions.setAccounts({ commit }, accounts);
      expect(commit).toHaveBeenCalledWith('SET_ACCOUNTS', accounts);
    });

    it('clearAccounts commits CLEAR_ACCOUNTS', () => {
      actions.clearAccounts({ commit });
      expect(commit).toHaveBeenCalledWith('CLEAR_ACCOUNTS');
    });

    it('selectAccount commits SELECT_ACCOUNT', () => {
      actions.selectAccount({ commit }, 7);
      expect(commit).toHaveBeenCalledWith('SELECT_ACCOUNT', 7);
    });

    it('deselectAccount commits DESELECT_ACCOUNT', () => {
      actions.deselectAccount({ commit }, 7);
      expect(commit).toHaveBeenCalledWith('DESELECT_ACCOUNT', 7);
    });

    it('selectAllAccounts commits SELECT_ALL_ACCOUNTS', () => {
      actions.selectAllAccounts({ commit });
      expect(commit).toHaveBeenCalledWith('SELECT_ALL_ACCOUNTS');
    });

    it('selectPageAccounts commits SELECT_PAGE_ACCOUNTS', () => {
      actions.selectPageAccounts({ commit });
      expect(commit).toHaveBeenCalledWith('SELECT_PAGE_ACCOUNTS');
    });

    it('setPageAccounts commits SET_PAGE_ACCOUNTS', () => {
      const accounts = [account(1)];
      actions.setPageAccounts({ commit }, accounts);
      expect(commit).toHaveBeenCalledWith('SET_PAGE_ACCOUNTS', accounts);
    });

    it('deselectAllAccounts commits DESELECT_ALL_ACCOUNTS', () => {
      actions.deselectAllAccounts({ commit });
      expect(commit).toHaveBeenCalledWith('DESELECT_ALL_ACCOUNTS');
    });

    it('setLastSelectedSyncOption commits SET_LAST_SELECTED_SYNC_OPTION', () => {
      actions.setLastSelectedSyncOption({ commit }, 'sync-selected');
      expect(commit).toHaveBeenCalledWith(
        'SET_LAST_SELECTED_SYNC_OPTION',
        'sync-selected'
      );
    });

    it('setHideButtons commits SET_HIDE_BUTTONS', () => {
      actions.setHideButtons({ commit }, true);
      expect(commit).toHaveBeenCalledWith('SET_HIDE_BUTTONS', true);
    });
  });
});
