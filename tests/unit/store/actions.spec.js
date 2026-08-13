jest.mock('configcat-js', () => {
  const mockClient = {
    forceRefreshAsync: jest.fn().mockResolvedValue(undefined),
    getAllValuesAsync: jest.fn(),
  };

  return {
    getClient: jest.fn(() => mockClient),
    PollingMode: { ManualPoll: 'ManualPoll' },
  };
});

jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => {
  const actual = jest.requireActual('@/api');
  return {
    ...actual,
    loginUser: jest.fn(),
    signup: jest.fn(),
    getListGroups: jest.fn(),
  };
});

jest.mock('@/auth/session', () => ({
  clearAuthSession: jest.fn(),
  isUnauthenticatedError: jest.fn(),
}));

import mutations from '@/store/mutations';
import * as types from '@/store/mutation-types';
import * as api from '@/api';
import authAxios from '@/api/AuthAxios';
import { clearAuthSession, isUnauthenticatedError } from '@/auth/session';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

let actions;
let mockConfigCatClient;

const createCommit = (state) =>
  jest.fn((type, payload) => {
    mutations[type](state, payload);
  });

describe('store/actions.js', () => {
  let commit;

  beforeAll(() => {
    jest.isolateModules(() => {
      mockConfigCatClient = require('configcat-js').getClient();
      actions = require('@/store/actions').default;
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
    commit = jest.fn();
    resetIntegrationsAuthAxiosMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  describe('login', () => {
    it('commits login/loading and resolves when api succeeds with access token', async () => {
      const response = { user: { id: 1 } };
      api.loginUser.mockResolvedValue(response);
      localStorage.getItem.mockReturnValue('access-token');

      await expect(
        actions.login(
          { state: {}, commit, rootState: {} },
          { email: 'a@b.com' }
        )
      ).resolves.toEqual(response);

      expect(commit).toHaveBeenCalledWith(types.LOGIN);
      expect(commit).toHaveBeenCalledWith(types.LOADING);
      expect(api.loginUser).toHaveBeenCalledWith({ email: 'a@b.com' });
      expect(commit).toHaveBeenCalledWith(types.LOGIN_SUCCESS);
    });

    it('rejects when loginUser fails', async () => {
      const err = new Error('invalid credentials');
      api.loginUser.mockRejectedValue(err);

      await expect(
        actions.login(
          { state: {}, commit, rootState: {} },
          { email: 'a@b.com' }
        )
      ).rejects.toBe(err);
    });

    it('does not commit LOGIN_SUCCESS when api succeeds without access token', async () => {
      api.loginUser.mockResolvedValue({ user: { id: 1 } });
      localStorage.getItem.mockReturnValue(null);

      const pending = actions.login(
        { state: {}, commit, rootState: {} },
        { email: 'a@b.com' }
      );
      await Promise.resolve();

      expect(commit).toHaveBeenCalledWith(types.LOGIN);
      expect(commit).not.toHaveBeenCalledWith(types.LOGIN_SUCCESS);
      await expect(
        Promise.race([
          pending,
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('timeout')), 50)
          ),
        ])
      ).rejects.toThrow('timeout');
    });
  });

  describe('logout', () => {
    it('commits LOGOUT', () => {
      actions.logout({ commit });
      expect(commit).toHaveBeenCalledWith(types.LOGOUT);
    });
  });

  describe('refreshUser', () => {
    it('rejects when there is no access token', async () => {
      localStorage.getItem.mockReturnValue(null);

      await expect(actions.refreshUser({ commit })).rejects.toThrow(
        'No access token'
      );
    });

    it('commits FETCH_USER when getCurrentUser succeeds', async () => {
      localStorage.getItem.mockReturnValue('access-token');

      const mockUser = { id: 1, email: 'test@example.com' };
      setupIntegrationsAuthAxiosGet({
        user: { data: mockUser },
      });

      await expect(actions.refreshUser({ commit })).resolves.toBeUndefined();

      expect(commit).toHaveBeenCalledWith(types.FETCH_USER);
      expect(localStorage.setItem).toHaveBeenCalledWith(
        'user',
        JSON.stringify(mockUser)
      );
    });

    it('clears session and logs out on unauthenticated errors', async () => {
      localStorage.getItem.mockReturnValue('access-token');
      const err = new Error('Unauthorized');

      setupIntegrationsAuthAxiosGet({
        user: () => {
          throw err;
        },
      });

      isUnauthenticatedError.mockReturnValue(true);

      await expect(actions.refreshUser({ commit })).rejects.toBe(err);

      expect(clearAuthSession).toHaveBeenCalled();
      expect(commit).toHaveBeenCalledWith(types.LOGOUT);
    });

    it('rejects without logging out for other errors', async () => {
      localStorage.getItem.mockReturnValue('access-token');
      const err = new Error('Server error');

      setupIntegrationsAuthAxiosGet({
        user: () => {
          throw err;
        },
      });

      isUnauthenticatedError.mockReturnValue(false);

      await expect(actions.refreshUser({ commit })).rejects.toBe(err);

      expect(clearAuthSession).not.toHaveBeenCalled();
      expect(commit).not.toHaveBeenCalledWith(types.LOGOUT);
    });
  });

  describe('signup', () => {
    it('resolves and commits LOGIN_SUCCESS on success', async () => {
      const payload = { email: 'new@example.com', password: 'secret' };
      const response = { id: 2 };
      api.signup.mockResolvedValue(response);

      await expect(actions.signup({ commit }, payload)).resolves.toEqual(
        response
      );
      expect(api.signup).toHaveBeenCalledWith(payload);
      expect(commit).toHaveBeenCalledWith(types.LOGIN_SUCCESS);
    });

    it('rejects when signup fails', async () => {
      const err = new Error('signup failed');
      api.signup.mockRejectedValue(err);

      await expect(actions.signup({ commit }, {})).rejects.toBe(err);
    });
  });

  describe('featureFlagSettingUpdate', () => {
    it('commits the payload', () => {
      const payload = { name: 'SkippedCampaignStat', setting: true };
      actions.featureFlagSettingUpdate({ commit }, payload);
      expect(commit).toHaveBeenCalledWith(
        types.FEATURE_FLAG_SETTING_UPDATE,
        payload
      );
    });

    it('persists hqDataMapping to localStorage', () => {
      actions.featureFlagSettingUpdate(
        { commit },
        { name: 'hqDataMapping', setting: true }
      );
      expect(localStorage.setItem).toHaveBeenCalledWith('hq_mapping', true);
    });

    it('does not persist other feature flag settings', () => {
      actions.featureFlagSettingUpdate(
        { commit },
        { name: 'SkippedCampaignStat', setting: false }
      );
      expect(localStorage.setItem).not.toHaveBeenCalled();
    });
  });

  describe('getConfigCat', () => {
    const state = {
      user: {
        id: 42,
        email: 'user@example.com',
        current_account: { id: 7 },
        current_account_vendor_data: { vendor: 'marianatek' },
      },
    };

    it('fetches config cat values and commits merged feature flags', async () => {
      mockConfigCatClient.getAllValuesAsync.mockResolvedValue([
        { settingKey: 'growthHub', settingValue: true },
        { settingKey: 'automationsDropdownMenu', settingValue: false },
      ]);
      process.env.VUE_APP_GROWTH_FEATURE_FLAGS = '{}';

      await actions.getConfigCat({ commit, state });

      expect(mockConfigCatClient.forceRefreshAsync).toHaveBeenCalled();
      expect(mockConfigCatClient.getAllValuesAsync).toHaveBeenCalledWith({
        identifier: '42',
        email: 'user@example.com',
        custom: {
          account_id: '7',
          vendor: 'marianatek',
        },
      });
      expect(commit).toHaveBeenCalledWith('initializeFeatureFlags', {
        growthHub: true,
        automationsDropdownMenu: false,
        isGrowthHubActive: true,
      });
    });

    it('applies local growth feature flag overrides', async () => {
      mockConfigCatClient.getAllValuesAsync.mockResolvedValue([
        { settingKey: 'growthHub', settingValue: false },
      ]);
      process.env.VUE_APP_GROWTH_FEATURE_FLAGS = JSON.stringify({
        growthHub: true,
        customFlag: 'enabled',
      });

      await actions.getConfigCat({ commit, state });

      expect(commit).toHaveBeenCalledWith('initializeFeatureFlags', {
        growthHub: true,
        customFlag: 'enabled',
        isGrowthHubActive: true,
      });
    });

    it('defaults growth feature flag overrides to an empty object', async () => {
      mockConfigCatClient.getAllValuesAsync.mockResolvedValue([
        { settingKey: 'growthHub', settingValue: true },
      ]);
      delete process.env.VUE_APP_GROWTH_FEATURE_FLAGS;

      await actions.getConfigCat({ commit, state });

      expect(commit).toHaveBeenCalledWith('initializeFeatureFlags', {
        growthHub: true,
        isGrowthHubActive: true,
      });
    });

    it('reads the multi account enabled flag into feature flags', async () => {
      mockConfigCatClient.getAllValuesAsync.mockResolvedValue([
        { settingKey: 'multiAccountEnabled', settingValue: true },
      ]);
      process.env.VUE_APP_GROWTH_FEATURE_FLAGS = '{}';

      await actions.getConfigCat({ commit, state });

      expect(commit).toHaveBeenCalledWith(
        'initializeFeatureFlags',
        expect.objectContaining({
          multiAccountEnabled: true,
        })
      );
    });

    it('applies a local override for multi account enabled', async () => {
      mockConfigCatClient.getAllValuesAsync.mockResolvedValue([
        { settingKey: 'multiAccountEnabled', settingValue: false },
      ]);
      process.env.VUE_APP_GROWTH_FEATURE_FLAGS = JSON.stringify({
        multiAccountEnabled: true,
      });

      await actions.getConfigCat({ commit, state });

      expect(commit).toHaveBeenCalledWith(
        'initializeFeatureFlags',
        expect.objectContaining({
          multiAccountEnabled: true,
        })
      );
    });

    it('targets the session current account by default', async () => {
      mockConfigCatClient.getAllValuesAsync.mockResolvedValue([]);
      process.env.VUE_APP_GROWTH_FEATURE_FLAGS = '{}';

      await actions.getConfigCat({ commit, state });

      expect(mockConfigCatClient.getAllValuesAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          custom: expect.objectContaining({ account_id: '7' }),
        })
      );
    });

    it('targets an explicit account id override when provided', async () => {
      mockConfigCatClient.getAllValuesAsync.mockResolvedValue([]);
      process.env.VUE_APP_GROWTH_FEATURE_FLAGS = '{}';

      await actions.getConfigCat({ commit, state }, { accountId: 99 });

      expect(mockConfigCatClient.getAllValuesAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          custom: expect.objectContaining({ account_id: '99' }),
        })
      );
    });

    it('targets the route-synced account context, not the mismatched session account (BTQ2-98 / T46)', async () => {
      mockConfigCatClient.getAllValuesAsync.mockResolvedValue([]);
      process.env.VUE_APP_GROWTH_FEATURE_FLAGS = '{}';

      // getters.accountContextId resolves to the URL account (321) while the
      // session current_account is still 7.
      await actions.getConfigCat({
        commit,
        state,
        getters: { accountContextId: '321' },
      });

      expect(mockConfigCatClient.getAllValuesAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          custom: expect.objectContaining({ account_id: '321' }),
        })
      );
    });

    it('targets routeAccountId before multiAccountEnabled / accountContextId settle (cold open)', async () => {
      mockConfigCatClient.getAllValuesAsync.mockResolvedValue([]);
      process.env.VUE_APP_GROWTH_FEATURE_FLAGS = '{}';

      // Cold open: routeAccountId synced from the path, but accountContextId
      // still returns the session account because multiAccountEnabled is not
      // loaded yet (that flag is what getConfigCat itself fetches).
      await actions.getConfigCat({
        commit,
        state: { ...state, routeAccountId: '321' },
        getters: { accountContextId: 7 },
      });

      expect(mockConfigCatClient.getAllValuesAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          custom: expect.objectContaining({ account_id: '321' }),
        })
      );
    });

    it('targets a digits-first window path when routeAccountId is not synced yet', async () => {
      mockConfigCatClient.getAllValuesAsync.mockResolvedValue([]);
      process.env.VUE_APP_GROWTH_FEATURE_FLAGS = '{}';

      const originalPath = window.location.pathname;
      window.history.pushState({}, '', '/321/dashboard');

      try {
        await actions.getConfigCat({
          commit,
          state: { ...state, routeAccountId: null },
          // Chicken-egg: accountContextId still session-scoped until flags load.
          getters: { accountContextId: 7 },
        });

        expect(mockConfigCatClient.getAllValuesAsync).toHaveBeenCalledWith(
          expect.objectContaining({
            custom: expect.objectContaining({ account_id: '321' }),
          })
        );
      } finally {
        window.history.pushState({}, '', originalPath);
      }
    });

    it('prefers an explicit override over the route-synced context', async () => {
      mockConfigCatClient.getAllValuesAsync.mockResolvedValue([]);
      process.env.VUE_APP_GROWTH_FEATURE_FLAGS = '{}';

      await actions.getConfigCat(
        { commit, state, getters: { accountContextId: '321' } },
        { accountId: 99 }
      );

      expect(mockConfigCatClient.getAllValuesAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          custom: expect.objectContaining({ account_id: '99' }),
        })
      );
    });
  });

  describe('peekMultiAccountEnabled (Linear T52)', () => {
    const state = {
      user: {
        id: 42,
        email: 'user@example.com',
        current_account: { id: 7 },
        current_account_vendor_data: { vendor: 'marianatek' },
      },
    };

    it('returns true when ConfigCat reports multiAccountEnabled for the account', async () => {
      mockConfigCatClient.getAllValuesAsync.mockResolvedValue([
        { settingKey: 'multiAccountEnabled', settingValue: true },
        { settingKey: 'growthHub', settingValue: false },
      ]);
      process.env.VUE_APP_GROWTH_FEATURE_FLAGS = '{}';

      const result = await actions.peekMultiAccountEnabled(
        { state },
        { accountId: 7 }
      );

      expect(result).toBe(true);
      expect(mockConfigCatClient.getAllValuesAsync).toHaveBeenCalledWith({
        identifier: '42',
        email: 'user@example.com',
        custom: {
          account_id: '7',
          vendor: 'marianatek',
        },
      });
      expect(commit).not.toHaveBeenCalled();
    });

    it('returns false when the flag is off and does not commit', async () => {
      mockConfigCatClient.getAllValuesAsync.mockResolvedValue([
        { settingKey: 'multiAccountEnabled', settingValue: false },
      ]);
      process.env.VUE_APP_GROWTH_FEATURE_FLAGS = '{}';

      await expect(
        actions.peekMultiAccountEnabled({ state, commit }, { accountId: 321 })
      ).resolves.toBe(false);
      expect(commit).not.toHaveBeenCalled();
    });

    it('honors local VUE_APP_GROWTH_FEATURE_FLAGS override without calling ConfigCat', async () => {
      process.env.VUE_APP_GROWTH_FEATURE_FLAGS = JSON.stringify({
        multiAccountEnabled: true,
      });

      await expect(
        actions.peekMultiAccountEnabled({ state, commit }, { accountId: 7 })
      ).resolves.toBe(true);
      expect(mockConfigCatClient.getAllValuesAsync).not.toHaveBeenCalled();
      expect(commit).not.toHaveBeenCalled();
    });

    it('returns false when accountId is missing', async () => {
      await expect(
        actions.peekMultiAccountEnabled({ state, commit }, {})
      ).resolves.toBe(false);
      expect(mockConfigCatClient.getAllValuesAsync).not.toHaveBeenCalled();
    });
  });

  describe('validateRouteAccount', () => {
    it('validates the URL account via the already-prefixed v2/accounts/{id}/user path', async () => {
      const userData = {
        id: 1,
        current_account: { id: 321, good_standing: true },
      };
      setupIntegrationsAuthAxiosGet({
        'v2/accounts/321/user': { data: userData },
      });

      const state = { routeAccountId: '321', routeAccountUser: null };
      const result = await actions.validateRouteAccount(
        { commit, state },
        { accountId: 321 }
      );

      // Exactly `v2/accounts/{id}/user` — a single prefix, no nested double
      // prefix (AuthAxios / T47 must not prefix it again).
      expect(authAxios.get).toHaveBeenCalledWith('v2/accounts/321/user');
      expect(result).toEqual(userData);
      expect(commit).toHaveBeenCalledWith(
        types.SET_ROUTE_ACCOUNT_USER,
        userData
      );
    });

    it('reuses a matching cached routeAccountUser without refetching', async () => {
      const cached = {
        id: 1,
        current_account: { id: 321, good_standing: true },
      };
      const state = { routeAccountId: '321', routeAccountUser: cached };

      const result = await actions.validateRouteAccount(
        { commit, state },
        { accountId: 321 }
      );

      expect(result).toBe(cached);
      expect(authAxios.get).not.toHaveBeenCalled();
      expect(commit).not.toHaveBeenCalled();
    });

    it('bypasses the cache and refetches when refresh is true', async () => {
      const cached = {
        id: 1,
        current_account: { id: 321, good_standing: true, real_time: false },
      };
      const fresh = {
        id: 1,
        current_account: { id: 321, good_standing: true, real_time: true },
      };
      setupIntegrationsAuthAxiosGet({
        'v2/accounts/321/user': { data: fresh },
      });
      const state = { routeAccountId: '321', routeAccountUser: cached };

      const result = await actions.validateRouteAccount(
        { commit, state },
        { accountId: 321, refresh: true }
      );

      expect(authAxios.get).toHaveBeenCalledWith('v2/accounts/321/user');
      expect(result).toEqual(fresh);
      expect(commit).toHaveBeenCalledWith(types.SET_ROUTE_ACCOUNT_USER, fresh);
    });

    it('rejects when no accountId is provided', async () => {
      await expect(
        actions.validateRouteAccount({ commit, state: {} }, {})
      ).rejects.toThrow('accountId');
      expect(authAxios.get).not.toHaveBeenCalled();
    });
  });

  describe('fetchMemberships (Linear T52)', () => {
    it('fetches memberships from GET users/memberships and caches them', async () => {
      const memberships = [
        { id: 321, name: 'Acme' },
        { id: 654, name: 'Globex' },
      ];
      setupIntegrationsAuthAxiosGet({
        'users/memberships': { memberships },
      });
      const state = { memberships: [], membershipsLoaded: false };
      const cachingCommit = createCommit(state);

      const result = await actions.fetchMemberships({
        commit: cachingCommit,
        state,
      });

      expect(authAxios.get).toHaveBeenCalledWith('users/memberships');
      expect(cachingCommit).toHaveBeenCalledWith(
        types.SET_MEMBERSHIPS,
        memberships
      );
      expect(state.memberships).toEqual(memberships);
      expect(state.membershipsLoaded).toBe(true);
      expect(result).toEqual(memberships);
    });

    it('returns the cached memberships without re-fetching', async () => {
      const memberships = [{ id: 321, name: 'Acme' }];
      const state = { memberships, membershipsLoaded: true };

      const result = await actions.fetchMemberships({ commit, state });

      expect(authAxios.get).not.toHaveBeenCalled();
      expect(commit).not.toHaveBeenCalled();
      expect(result).toEqual(memberships);
    });

    it('caches a successful empty membership list', async () => {
      setupIntegrationsAuthAxiosGet({
        'users/memberships': { memberships: [] },
      });
      const state = { memberships: [], membershipsLoaded: false };
      const cachingCommit = createCommit(state);

      const first = await actions.fetchMemberships({
        commit: cachingCommit,
        state,
      });
      const second = await actions.fetchMemberships({
        commit: cachingCommit,
        state,
      });

      expect(authAxios.get).toHaveBeenCalledTimes(1);
      expect(state.membershipsLoaded).toBe(true);
      expect(first).toEqual([]);
      expect(second).toEqual([]);
    });

    it('re-fetches when refresh is requested', async () => {
      const memberships = [{ id: 999, name: 'Initech' }];
      setupIntegrationsAuthAxiosGet({
        'users/memberships': { memberships },
      });
      const state = {
        memberships: [{ id: 321, name: 'Acme' }],
        membershipsLoaded: true,
      };
      const cachingCommit = createCommit(state);

      await actions.fetchMemberships(
        { commit: cachingCommit, state },
        { refresh: true }
      );

      expect(authAxios.get).toHaveBeenCalledWith('users/memberships');
      expect(state.memberships).toEqual(memberships);
    });
  });

  describe('segment and preference actions', () => {
    it('getAllSegmentForms commits CONDITIONS_FORMS', () => {
      const payload = [{ id: 1 }];
      actions.getAllSegmentForms({ commit }, payload);
      expect(commit).toHaveBeenCalledWith(types.CONDITIONS_FORMS, payload);
    });

    it('getAllSegmentWaivers commits CONDITIONS_WAIVER', () => {
      const payload = [{ id: 2 }];
      actions.getAllSegmentWaivers({ commit }, payload);
      expect(commit).toHaveBeenCalledWith(types.CONDITIONS_WAIVER, payload);
    });

    it('setUserPreference commits USER_PREFERENCES', () => {
      const payload = { theme: 'dark' };
      actions.setUserPreference({ commit }, payload);
      expect(commit).toHaveBeenCalledWith(types.USER_PREFERENCES, payload);
    });
  });

  describe('getSegmentGroups', () => {
    it('fetches segment groups when cache is empty', async () => {
      const list_groups = [{ id: 'group-1' }];
      api.getListGroups.mockResolvedValue({ list_groups });
      const state = { segmentGroups: [] };
      const segmentCommit = createCommit(state);

      await expect(
        actions.getSegmentGroups({ commit: segmentCommit, state })
      ).resolves.toEqual(list_groups);

      expect(api.getListGroups).toHaveBeenCalled();
      expect(segmentCommit).toHaveBeenCalledWith(
        types.SET_SEGMENT_GROUPS,
        list_groups
      );
    });

    it('returns cached segment groups without refetching', async () => {
      const cached = [{ id: 'cached-group' }];
      const state = { segmentGroups: cached };
      const segmentCommit = createCommit(state);

      await expect(
        actions.getSegmentGroups({ commit: segmentCommit, state })
      ).resolves.toEqual(cached);

      expect(api.getListGroups).not.toHaveBeenCalled();
      expect(segmentCommit).not.toHaveBeenCalled();
    });

    it('refetches when refresh is true even with cached groups', async () => {
      const cached = [{ id: 'cached-group' }];
      const refreshed = [{ id: 'fresh-group' }];
      api.getListGroups.mockResolvedValue({ list_groups: refreshed });
      const state = { segmentGroups: cached };
      const segmentCommit = createCommit(state);

      await expect(
        actions.getSegmentGroups(
          { commit: segmentCommit, state },
          { refresh: true }
        )
      ).resolves.toEqual(refreshed);

      expect(api.getListGroups).toHaveBeenCalled();
      expect(segmentCommit).toHaveBeenCalledWith(
        types.SET_SEGMENT_GROUPS,
        refreshed
      );
    });
  });

  describe('clearAccountScopedCaches', () => {
    it('clears segmentGroups so the next getSegmentGroups refetches', () => {
      actions.clearAccountScopedCaches({ commit });
      expect(commit).toHaveBeenCalledWith(types.SET_SEGMENT_GROUPS, []);
      expect(commit).toHaveBeenCalledWith(types.SET_ROUTE_ACCOUNT_USER, null);
    });
  });
});
