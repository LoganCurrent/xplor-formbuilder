export const campaignsModule = {
  namespaced: true,
  state: {
    syncStatus: {},
    syncHistory: {},
    permissions: {},
    selectedAccounts: {},
    lastSelectedSyncOption: null,
    pageAccounts: [],
    allLoadedAccounts: [],
    hideButtons: false,
  },
  mutations: {
    SELECT_ACCOUNT(state, accountId) {
      state.selectedAccounts[accountId] = true;
    },
    DESELECT_ACCOUNT(state, accountId) {
      state.selectedAccounts[accountId] = false;
    },
    SELECT_ALL_ACCOUNTS(state) {
      state.allLoadedAccounts.forEach((account) => {
        state.selectedAccounts[account.account_id] = true;
      });
    },
    SELECT_PAGE_ACCOUNTS(state) {
      state.pageAccounts.forEach((account) => {
        state.selectedAccounts[account.account_id] = true;
      });
    },
    DESELECT_ALL_ACCOUNTS(state) {
      state.selectedAccounts = {};
    },
    SET_ACCOUNTS(state, payload) {
      state.allLoadedAccounts = payload;
    },
    SET_PAGE_ACCOUNTS(state, payload) {
      state.pageAccounts = payload;

      payload.forEach((newAcc) => {
        const index = state.allLoadedAccounts.findIndex(
          (acc) => acc.account_id === newAcc.account_id
        );

        if (index !== -1) {
          state.allLoadedAccounts.splice(index, 1, newAcc); // Replace
        } else {
          state.allLoadedAccounts.push(newAcc); // Add new
        }
      });
    },
    CLEAR_ACCOUNTS(state) {
      state.pageAccounts = [];
      state.allLoadedAccounts = [];
    },
    SET_LAST_SELECTED_SYNC_OPTION(state, option) {
      state.lastSelectedSyncOption = option;
    },
    SET_HIDE_BUTTONS(state, hideButtons) {
      state.hideButtons = hideButtons;
    },
  },
  getters: {
    selectedAccounts: (state) => {
      return state.selectedAccounts;
    },
    hideButtons: (state) => {
      return state.hideButtons;
    },
    isAccountSelected: (state) => (accountId) => {
      return Boolean(state.selectedAccounts[accountId]);
    },
    selectedAccountsCount: (state) => {
      return Object.values(state.selectedAccounts).filter(Boolean).length;
    },
    lastSelectedSyncOption: (state) => {
      return state.lastSelectedSyncOption;
    },
  },
  actions: {
    setAccounts({ commit }, accounts) {
      commit('SET_ACCOUNTS', accounts);
    },
    clearAccounts({ commit }) {
      commit('CLEAR_ACCOUNTS');
    },
    selectAccount({ commit }, accountId) {
      commit('SELECT_ACCOUNT', accountId);
    },
    deselectAccount({ commit }, accountId) {
      commit('DESELECT_ACCOUNT', accountId);
    },
    selectAllAccounts({ commit }) {
      commit('SELECT_ALL_ACCOUNTS');
    },
    selectPageAccounts({ commit }) {
      commit('SELECT_PAGE_ACCOUNTS');
    },
    setPageAccounts({ commit }, accounts) {
      commit('SET_PAGE_ACCOUNTS', accounts);
    },
    deselectAllAccounts({ commit }) {
      commit('DESELECT_ALL_ACCOUNTS');
    },
    setLastSelectedSyncOption({ commit }, option) {
      commit('SET_LAST_SELECTED_SYNC_OPTION', option);
    },
    setHideButtons({ commit }, hideButtons) {
      commit('SET_HIDE_BUTTONS', hideButtons);
    },
  },
};
