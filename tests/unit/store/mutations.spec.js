import mutations from '@/store/mutations';
import * as types from '@/store/mutation-types';
import { setContext, setUser } from '@sentry/vue';

jest.mock('@sentry/vue', () => ({
  setContext: jest.fn(),
  setUser: jest.fn(),
}));

describe('store/mutations.js', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('LOGIN', () => {
    it('marks the store as pending and loading', () => {
      const state = { pending: false, loading: false };
      mutations[types.LOGIN](state);
      expect(state).toMatchObject({ pending: true, loading: true });
    });
  });

  describe('LOGIN_SUCCESS', () => {
    it('hydrates tokens from localStorage and flags the user as logged in', () => {
      localStorage.getItem
        .mockReturnValueOnce('access-123')
        .mockReturnValueOnce('refresh-456');
      const state = {
        access_token: null,
        refresh_token: null,
        isLoggedIn: false,
        pending: true,
        loading: true,
      };

      mutations[types.LOGIN_SUCCESS](state);

      expect(state).toMatchObject({
        access_token: 'access-123',
        refresh_token: 'refresh-456',
        isLoggedIn: true,
        pending: false,
        loading: false,
      });
      expect(localStorage.getItem).toHaveBeenCalledWith('access_token');
      expect(localStorage.getItem).toHaveBeenCalledWith('refresh_token');
    });
  });

  describe('LOGIN_FAILURE', () => {
    it('clears tokens and resets the user', () => {
      const state = {
        isLoggedIn: true,
        pending: true,
        access_token: 'a',
        refresh_token: 'b',
        user: { id: 1 },
      };

      mutations[types.LOGIN_FAILURE](state);

      expect(state).toEqual({
        isLoggedIn: false,
        pending: false,
        access_token: null,
        refresh_token: null,
        user: {},
      });
    });
  });

  describe('FETCH_USER', () => {
    it('parses the user from localStorage and reports it to Sentry', () => {
      const user = {
        id: 7,
        email: 'user@example.com',
        current_account: { name: 'Acme', id: 42, vendor: 'brandbot' },
      };
      localStorage.getItem.mockReturnValueOnce(JSON.stringify(user));
      const state = { user: null };

      mutations[types.FETCH_USER](state);

      expect(state.user).toEqual(user);
      expect(setUser).toHaveBeenCalledWith({
        id: 7,
        email: 'user@example.com',
      });
      expect(setContext).toHaveBeenCalledWith('account', {
        name: 'Acme',
        id: 42,
        vendor: 'brandbot',
      });
    });
  });

  describe('LOGOUT', () => {
    it('clears auth state and resets Sentry context', () => {
      const state = {
        isLoggedIn: true,
        access_token: 'a',
        refresh_token: 'b',
        user: { id: 1 },
        routeAccountUser: { current_account: { id: 321 } },
      };

      mutations[types.LOGOUT](state);

      expect(state).toEqual({
        isLoggedIn: false,
        access_token: null,
        refresh_token: null,
        user: {},
        routeAccountUser: null,
      });
      expect(setUser).toHaveBeenCalledWith(null);
      expect(setContext).toHaveBeenCalledWith('account', null);
    });
  });

  describe('LOADING / LOADED', () => {
    it('LOADING sets loading true', () => {
      const state = { loading: false };
      mutations[types.LOADING](state);
      expect(state.loading).toBe(true);
    });

    it('LOADED sets loading false', () => {
      const state = { loading: true };
      mutations[types.LOADED](state);
      expect(state.loading).toBe(false);
    });
  });

  describe('FEATURE_FLAG_SETTING_UPDATE', () => {
    it('updates the named feature flag setting', () => {
      const state = { featureFlagSettings: { existing: 'x' } };
      mutations[types.FEATURE_FLAG_SETTING_UPDATE](state, {
        name: 'hqDataMapping',
        setting: true,
      });
      expect(state.featureFlagSettings).toEqual({
        existing: 'x',
        hqDataMapping: true,
      });
    });
  });

  describe('initializeFeatureFlags', () => {
    it('copies only known feature flag keys from the payload', () => {
      const state = {
        featureFlags: { flagA: false, flagB: false },
      };
      mutations.initializeFeatureFlags(state, {
        flagA: true,
        flagB: true,
        unknownFlag: true,
      });
      expect(state.featureFlags).toEqual({ flagA: true, flagB: true });
      expect(state.featureFlags).not.toHaveProperty('unknownFlag');
    });
  });

  describe('CONDITIONS_FORMS / CONDITIONS_WAIVER', () => {
    it('CONDITIONS_FORMS stores the payload', () => {
      const state = { conditionsForms: null };
      const payload = [{ id: 1 }];
      mutations[types.CONDITIONS_FORMS](state, payload);
      expect(state.conditionsForms).toBe(payload);
    });

    it('CONDITIONS_WAIVER stores the payload', () => {
      const state = { conditionsWaiver: null };
      const payload = [{ id: 2 }];
      mutations[types.CONDITIONS_WAIVER](state, payload);
      expect(state.conditionsWaiver).toBe(payload);
    });
  });

  describe('USER_PREFERENCES', () => {
    it('merges preferences and persists them to sessionStorage', () => {
      const setItemSpy = jest.spyOn(window.sessionStorage.__proto__, 'setItem');
      const state = { userPreferences: { theme: 'light', density: 'comfy' } };

      mutations[types.USER_PREFERENCES](state, { theme: 'dark' });

      expect(state.userPreferences).toEqual({
        theme: 'dark',
        density: 'comfy',
      });
      expect(setItemSpy).toHaveBeenCalledWith(
        types.USER_PREFERENCES,
        JSON.stringify({ theme: 'dark', density: 'comfy' })
      );
      setItemSpy.mockRestore();
    });
  });

  describe('UPDATE_SMS_UNREAD', () => {
    it('sets the unread count on the current account', () => {
      const state = { user: { current_account: { sms_unread: 0 } } };
      mutations[types.UPDATE_SMS_UNREAD](state, 5);
      expect(state.user.current_account.sms_unread).toBe(5);
    });

    it('defaults to 0 when the count is falsy', () => {
      const state = { user: { current_account: { sms_unread: 9 } } };
      mutations[types.UPDATE_SMS_UNREAD](state, undefined);
      expect(state.user.current_account.sms_unread).toBe(0);
    });

    it('is a no-op when there is no current account', () => {
      const state = { user: null };
      expect(() => mutations[types.UPDATE_SMS_UNREAD](state, 3)).not.toThrow();
      expect(state.user).toBeNull();
    });

    it('updates routeAccountUser when URL context differs from session', () => {
      const sessionAccount = { id: 1, sms_unread: 9 };
      const routeAccount = { id: 2, sms_unread: 4 };
      const state = {
        featureFlags: { multiAccountEnabled: true },
        routeAccountId: '2',
        user: { current_account: sessionAccount },
        routeAccountUser: { current_account: routeAccount },
      };

      mutations[types.UPDATE_SMS_UNREAD](state, 1);

      expect(routeAccount.sms_unread).toBe(1);
      expect(sessionAccount.sms_unread).toBe(9);
    });
  });

  describe('SET_SEGMENT_GROUPS', () => {
    it('replaces segment groups when they differ', () => {
      const state = { segmentGroups: [{ id: 1 }] };
      const next = [{ id: 2 }];
      mutations[types.SET_SEGMENT_GROUPS](state, next);
      expect(state.segmentGroups).toBe(next);
    });

    it('does not replace segment groups when deeply equal', () => {
      const original = [{ id: 1 }];
      const state = { segmentGroups: original };
      mutations[types.SET_SEGMENT_GROUPS](state, [{ id: 1 }]);
      expect(state.segmentGroups).toBe(original);
    });
  });

  describe('SET_ROUTE_ACCOUNT_ID', () => {
    it('stores the route account id as a string', () => {
      const state = { routeAccountId: null, routeAccountUser: null };
      mutations[types.SET_ROUTE_ACCOUNT_ID](state, 321);
      expect(state.routeAccountId).toBe('321');
      mutations[types.SET_ROUTE_ACCOUNT_ID](state, '654');
      expect(state.routeAccountId).toBe('654');
    });

    it('clears to null for empty/nullish values', () => {
      const state = { routeAccountId: '321', routeAccountUser: null };
      mutations[types.SET_ROUTE_ACCOUNT_ID](state, null);
      expect(state.routeAccountId).toBeNull();

      state.routeAccountId = '321';
      mutations[types.SET_ROUTE_ACCOUNT_ID](state, undefined);
      expect(state.routeAccountId).toBeNull();

      state.routeAccountId = '321';
      mutations[types.SET_ROUTE_ACCOUNT_ID](state, '');
      expect(state.routeAccountId).toBeNull();
    });

    it('clears a mismatched routeAccountUser when the URL account changes', () => {
      const state = {
        routeAccountId: '321',
        routeAccountUser: { current_account: { id: 321, franchise: false } },
      };
      mutations[types.SET_ROUTE_ACCOUNT_ID](state, '654');
      expect(state.routeAccountId).toBe('654');
      expect(state.routeAccountUser).toBeNull();
    });

    it('keeps routeAccountUser when the URL account id is unchanged', () => {
      const cached = { current_account: { id: 321, franchise: false } };
      const state = {
        routeAccountId: '321',
        routeAccountUser: cached,
      };
      mutations[types.SET_ROUTE_ACCOUNT_ID](state, '321');
      expect(state.routeAccountUser).toBe(cached);
    });
  });

  describe('SET_ROUTE_ACCOUNT_USER', () => {
    it('stores the path-scoped user payload', () => {
      const state = { routeAccountUser: null };
      const routeUser = { current_account: { id: 321, franchise: false } };
      mutations[types.SET_ROUTE_ACCOUNT_USER](state, routeUser);
      expect(state.routeAccountUser).toBe(routeUser);
    });

    it('clears to null for empty values', () => {
      const state = {
        routeAccountUser: { current_account: { id: 321 } },
      };
      mutations[types.SET_ROUTE_ACCOUNT_USER](state, null);
      expect(state.routeAccountUser).toBeNull();
    });
  });
});
