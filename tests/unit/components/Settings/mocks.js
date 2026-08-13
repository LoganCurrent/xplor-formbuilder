import Vuex from 'vuex';

Object.defineProperty(window, 'navigator', {
  value: {
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
  },
  writable: true,
});

Object.defineProperty(window, 'chrome', {
  value: {},
  writable: true,
});

const featureFlags = {
  moveLandingPageSettings: true,
};

const storeData = {
  state: {
    user: {
      current_account: {
        active_vendors: ['marianatek'],
        is_child: true,
        franchise: true,
        pivot: { permission: 'admin' },
        metadata: JSON.stringify({ internal_account_id: 'test-account-id' }),
      },
    },
  },
  getters: {
    activeVendor: () => 'marianatek',
    currentUserActiveVendor: () => 'marianatek',
    isHQ: () => true,
    isUIAVendor: () => true,
    showBilling: () => false,
    isLoggedIn: () => true,
    isConfirmed: () => true,
    featureFlags: () => featureFlags,
  },
  actions: {
    refreshUser: jest.fn().mockResolvedValue(Promise.resolve()),
  },
};

export const mockSuperAdminStore = new Vuex.Store({
  ...storeData,
  state: {
    user: {
      ...storeData.state.user,
      is_super: true,
    },
  },
  getters: {
    ...storeData.getters,
    isBrandBotAdmin: () => true,
    isStaff: () => true,
    featureFlags: () => featureFlags,
  },
});

export const mockNonSuperAdminStore = new Vuex.Store({
  ...storeData,
  state: {
    user: {
      ...storeData.state.user,
      is_super: false,
    },
  },
  getters: {
    ...storeData.getters,
    isBrandBotAdmin: () => false,
    isStaff: () => false,
    isHQ: () => false,
    isUIAVendor: () => false,
    featureFlags: () => featureFlags,
  },
});
