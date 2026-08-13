import * as types from './mutation-types';
import isEqual from 'lodash/isEqual';
import { setContext, setUser } from '@sentry/vue';
import { resolveContextAccount } from './getters';

export default {
  [types.LOGIN](state) {
    state.pending = true;
    state.loading = true;
  },
  [types.LOGIN_SUCCESS](state) {
    state.access_token = localStorage.getItem('access_token');
    state.refresh_token = localStorage.getItem('refresh_token');
    state.isLoggedIn = true;
    state.pending = false;
    state.loading = false;
  },
  [types.LOGIN_FAILURE](state) {
    state.isLoggedIn = false;
    state.pending = false;
    state.access_token = null;
    state.refresh_token = null;
    state.user = {};
  },
  [types.FETCH_USER](state) {
    state.user = JSON.parse(localStorage.getItem('user'));
    setUser({
      id: state.user.id,
      email: state.user.email,
    });
    setContext('account', {
      name: state.user.current_account.name,
      id: state.user.current_account.id,
      vendor: state.user.current_account.vendor,
    });
  },
  [types.LOGOUT](state) {
    state.isLoggedIn = false;
    state.access_token = null;
    state.refresh_token = null;
    state.user = {};
    state.routeAccountUser = null;
    setUser(null);
    setContext('account', null);
  },
  [types.LOADING](state) {
    state.loading = true;
  },
  [types.LOADED](state) {
    state.loading = false;
  },
  [types.FEATURE_FLAG_SETTING_UPDATE](state, payload) {
    state.featureFlagSettings[payload.name] = payload.setting;
  },
  initializeFeatureFlags: (state, payload) => {
    Object.keys(state.featureFlags).forEach(
      (key) => (state.featureFlags[key] = payload[key])
    );
  },
  [types.CONDITIONS_FORMS](state, payload) {
    state.conditionsForms = payload;
  },
  [types.CONDITIONS_WAIVER](state, payload) {
    state.conditionsWaiver = payload;
  },
  [types.USER_PREFERENCES](state, payload) {
    // Create a new object to ensure reactivity
    state.userPreferences = {
      ...state.userPreferences,
      ...payload,
    };
    window.sessionStorage.setItem(
      types.USER_PREFERENCES,
      JSON.stringify(state.userPreferences)
    );
  },
  [types.UPDATE_SMS_UNREAD](state, unreadCount) {
    // Write to the URL-aware context account so navbar/inbox badges stay in
    // sync when multiAccountEnabled is on and the route account differs from
    // the session account.
    const account = resolveContextAccount(state);
    if (account) {
      account.sms_unread = unreadCount || 0;
    }
  },
  [types.SET_SEGMENT_GROUPS](state, segmentGroups) {
    if (!isEqual(state.segmentGroups, segmentGroups)) {
      state.segmentGroups = segmentGroups;
    }
  },
  [types.SET_MEMBERSHIPS](state, memberships) {
    state.memberships = Array.isArray(memberships) ? memberships : [];
    state.membershipsLoaded = true;
  },
  [types.SET_ROUTE_ACCOUNT_ID](state, accountId) {
    // Normalize to a non-empty string or null so getters have a single shape to
    // reason about. Route params arrive as strings; anything falsey clears the
    // per-tab account scope back to the session default.
    const next =
      accountId === undefined || accountId === null || accountId === ''
        ? null
        : String(accountId);
    // Drop a stale path-scoped profile when the URL account changes so identity
    // getters do not briefly report the previous account's franchise/vendor.
    const cachedId = state.routeAccountUser?.current_account?.id;
    if (
      state.routeAccountUser != null &&
      (next == null || String(cachedId) !== next)
    ) {
      state.routeAccountUser = null;
    }
    state.routeAccountId = next;
  },
  [types.SET_ROUTE_ACCOUNT_USER](state, routeUser) {
    state.routeAccountUser = routeUser ?? null;
  },
};
