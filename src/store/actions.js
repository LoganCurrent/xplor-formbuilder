import * as types from './mutation-types';
import * as api from '../api';
import * as configcat from 'configcat-js';
import { clearAuthSession, isUnauthenticatedError } from '@/auth/session';
import { accountIdFromPath } from '@/router/accountScopedRoutes';

const configCatClient = configcat.getClient(
  process.env.VUE_APP_CONFIG_CAT_SDK,
  configcat.PollingMode.ManualPoll,
  {
    cacheTimeToLiveSeconds: 0,
  }
);

// Coalesce concurrent getConfigCat for the same targeting account (router
// beforeEach may load flags before App.mounted2 does).
let getConfigCatInFlight = null;

export default {
  // eslint-disable-next-line no-unused-vars
  login({ state, commit, rootState }, creds) {
    commit(types.LOGIN);
    commit(types.LOADING);

    return new Promise((resolve, reject) => {
      api
        .loginUser(creds)
        .then((response) => {
          if (localStorage.getItem('access_token')) {
            resolve(response);
            commit(types.LOGIN_SUCCESS);
          }
        })
        .catch((err) => {
          reject(err);
        });
    });
  },
  logout({ commit }) {
    getConfigCatInFlight = null;
    commit(types.LOGOUT);
  },
  refreshUser({ commit }) {
    return new Promise((resolve, reject) => {
      if (!localStorage.getItem('access_token')) {
        reject(new Error('No access token'));
        return;
      }

      api
        .getCurrentUser()
        .then(() => {
          commit(types.FETCH_USER);
          resolve();
        })
        .catch((err) => {
          if (isUnauthenticatedError(err)) {
            clearAuthSession();
            commit(types.LOGOUT);
          }
          reject(err);
        });
    });
  },
  signup({ commit }, payload) {
    return new Promise((resolve, reject) => {
      api
        .signup(payload)
        .then((response) => {
          resolve(response);
          commit(types.LOGIN_SUCCESS);
        })
        .catch((err) => {
          reject(err);
        });
    });
  },
  featureFlagSettingUpdate({ commit }, payload) {
    commit(types.FEATURE_FLAG_SETTING_UPDATE, payload);
    if (payload.name === 'hqDataMapping') {
      localStorage.setItem('hq_mapping', payload.setting);
    }
  },
  async getConfigCat({ commit, state, getters }, { accountId } = {}) {
    // ConfigCat targeting account (BTQ2-98 / T46):
    //   1. explicit `accountId` override (e.g. right after an account switch),
    //   2. URL account — `routeAccountId` and/or a digits-first path — *without*
    //      waiting on `multiAccountEnabled` / `accountContextId`. That flag is
    //      itself loaded here, and on a cold open of `/{account_id}/…` the
    //      account parent is not registered yet (`params.account_id` missing,
    //      `accountContextId` still session-scoped). Preferring the path breaks
    //      the chicken-egg so per-account flags match the tab's URL account,
    //   3. `accountContextId` once the flag + route sync have settled,
    //   4. the session `current_account` (flat routes / flag off / no URL id).
    const targetingAccountId =
      accountId ??
      state.routeAccountId ??
      accountIdFromPath(
        typeof window !== 'undefined' ? window.location.pathname : ''
      ) ??
      getters?.accountContextId ??
      state.user?.current_account?.id;
    const inflightKey = `${targetingAccountId ?? ''}`;
    if (getConfigCatInFlight && getConfigCatInFlight.key === inflightKey) {
      return getConfigCatInFlight.promise;
    }

    const promise = (async () => {
      const userObject = {
        identifier: `${state.user?.id}`,
        email: state.user?.email,
        custom: {
          account_id: `${targetingAccountId}`,
          vendor: `${state.user?.current_account_vendor_data?.vendor}`,
        },
      };
      await configCatClient.forceRefreshAsync();
      const values = await configCatClient.getAllValuesAsync(userObject);
      const all = Object.fromEntries(
        values.map((v) => [v.settingKey, v.settingValue])
      );
      const localOverrides = JSON.parse(
        process.env.VUE_APP_GROWTH_FEATURE_FLAGS || '{}'
      );
      const ffs = {
        ...all,
        isGrowthHubActive:
          localOverrides.growthHub !== undefined
            ? localOverrides.growthHub
            : all.growthHub,
        ...localOverrides,
      };

      commit('initializeFeatureFlags', ffs);
    })().finally(() => {
      if (getConfigCatInFlight?.promise === promise) {
        getConfigCatInFlight = null;
      }
    });

    getConfigCatInFlight = { key: inflightKey, promise };
    return promise;
  },
  // Side-effect-free read of `multiAccountEnabled` for a specific account
  // (Linear T52 recovery gate). Used when the URL-targeted flag is off so we
  // can decide whether the membership-failure picker may run without committing
  // session-account flags into global Vuex (which would expand the pilot onto a
  // non-pilot URL account and retarget every other flag).
  async peekMultiAccountEnabled({ state }, { accountId } = {}) {
    if (accountId === undefined || accountId === null || accountId === '') {
      return false;
    }
    const localOverrides = JSON.parse(
      process.env.VUE_APP_GROWTH_FEATURE_FLAGS || '{}'
    );
    if (localOverrides.multiAccountEnabled !== undefined) {
      return Boolean(localOverrides.multiAccountEnabled);
    }
    const userObject = {
      identifier: `${state.user?.id}`,
      email: state.user?.email,
      custom: {
        account_id: `${accountId}`,
        vendor: `${state.user?.current_account_vendor_data?.vendor}`,
      },
    };
    await configCatClient.forceRefreshAsync();
    const values = await configCatClient.getAllValuesAsync(userObject);
    const flag = values.find((v) => v.settingKey === 'multiAccountEnabled');
    return Boolean(flag?.settingValue);
  },
  // Validate the URL account (BTQ2-98 / T46) via the already-prefixed
  // `GET v2/accounts/{account_id}/user` endpoint. Returns the path-scoped user
  // payload (profile, memberships, `good_standing`) for the account named in the
  // route, without mutating the session `current_account`. The relative URL is
  // built pre-prefixed on purpose so AuthAxios (T47) does not prefix it again.
  // Caches the payload as `routeAccountUser` when it matches `routeAccountId` so
  // `isHQ` can follow the URL account without an extra fetch. Pass
  // `{ refresh: true }` to bypass the cache and re-fetch — e.g. after a write
  // that mutates the URL account, so `contextAccount` reflects the new state.
  async validateRouteAccount({ commit, state }, { accountId, refresh } = {}) {
    if (accountId === undefined || accountId === null || accountId === '') {
      throw new Error('validateRouteAccount requires an accountId');
    }
    const cached = state.routeAccountUser;
    if (
      !refresh &&
      cached?.current_account != null &&
      String(cached.current_account.id) === String(accountId)
    ) {
      return cached;
    }
    const routeUser = await api.getAccountScopedUser(accountId);
    if (
      state.routeAccountId != null &&
      String(state.routeAccountId) === String(accountId)
    ) {
      commit(types.SET_ROUTE_ACCOUNT_USER, routeUser);
    }
    return routeUser;
  },
  // Load + cache the user's accessible accounts (`GET users/memberships`, Linear
  // T52) so the picker and the router guard share one fetch. `{ refresh: true }`
  // forces a re-fetch. Returns the memberships array.
  async fetchMemberships({ commit, state }, { refresh = false } = {}) {
    if (!refresh && state.membershipsLoaded) {
      return state.memberships;
    }
    const { memberships } = await api.getMemberships();
    commit(types.SET_MEMBERSHIPS, memberships);
    return state.memberships;
  },
  getAllSegmentForms({ commit }, payload) {
    commit(types.CONDITIONS_FORMS, payload);
  },
  getAllSegmentWaivers({ commit }, payload) {
    commit(types.CONDITIONS_WAIVER, payload);
  },
  setUserPreference({ commit }, payload) {
    commit(types.USER_PREFERENCES, payload);
  },
  async getSegmentGroups({ commit, state }, { refresh = false } = {}) {
    if (refresh || state.segmentGroups.length === 0) {
      const { list_groups } = await api.getListGroups();
      commit(types.SET_SEGMENT_GROUPS, list_groups);
    }
    return state.segmentGroups;
  },
  clearAccountScopedCaches({ commit }) {
    commit(types.SET_SEGMENT_GROUPS, []);
    commit(types.SET_ROUTE_ACCOUNT_USER, null);
  },
};
