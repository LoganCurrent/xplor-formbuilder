import { getAccountScopedUser } from '@/api/users.api';
import {
  clearAccountUuidCache,
  resolveAccountUuid,
} from '@/utils/inbox-realtime/accountUuidResolver';

jest.mock('@/api/users.api', () => ({
  getAccountScopedUser: jest.fn(),
}));

const SESSION_UUID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const ROUTE_UUID = '11111111-2222-3333-4444-555555555555';

function buildContext({
  multiAccountEnabled = false,
  sessionAccountId = 7,
  sessionAccountUuid = SESSION_UUID,
  accountContextId = 7,
  routeAccountId = null,
} = {}) {
  return {
    state: {
      featureFlags: { multiAccountEnabled },
      routeAccountId,
      user: {
        current_account: {
          id: sessionAccountId,
          uuid: sessionAccountUuid,
        },
      },
    },
    getters: { accountContextId },
  };
}

describe('accountUuidResolver', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearAccountUuidCache();
  });

  describe.each([
    [
      'single-account (multiAccountEnabled off)',
      {
        multiAccountEnabled: false,
        sessionAccountId: 7,
        accountContextId: 7,
      },
      SESSION_UUID,
      false,
    ],
    [
      'single-account ignores mismatched accountContextId when flag is off',
      {
        multiAccountEnabled: false,
        sessionAccountId: 7,
        accountContextId: '321',
      },
      SESSION_UUID,
      false,
    ],
    [
      'multi-account when path matches session account',
      {
        multiAccountEnabled: true,
        sessionAccountId: 7,
        accountContextId: 7,
      },
      SESSION_UUID,
      false,
    ],
    [
      'multi-account when path account id matches session as string',
      {
        multiAccountEnabled: true,
        sessionAccountId: 7,
        accountContextId: '7',
      },
      SESSION_UUID,
      false,
    ],
  ])(
    'resolveAccountUuid — %s',
    (_label, contextArgs, expectedUuid, shouldCallApi) => {
      it(`returns ${expectedUuid} without calling getAccountScopedUser`, async () => {
        const context = buildContext(contextArgs);

        await expect(resolveAccountUuid(context)).resolves.toBe(expectedUuid);
        expect(getAccountScopedUser).not.toHaveBeenCalled();
      });
    }
  );

  describe('multi-account path-scoped mismatch', () => {
    it('fetches the path-scoped user and returns its account UUID', async () => {
      getAccountScopedUser.mockResolvedValueOnce({
        current_account: { id: 321, uuid: ROUTE_UUID },
      });

      const context = buildContext({
        multiAccountEnabled: true,
        sessionAccountId: 7,
        accountContextId: '321',
        routeAccountId: '321',
      });

      await expect(resolveAccountUuid(context)).resolves.toBe(ROUTE_UUID);
      expect(getAccountScopedUser).toHaveBeenCalledTimes(1);
      expect(getAccountScopedUser).toHaveBeenCalledWith('321');
    });

    it('caches the scoped UUID by numeric accountContextId', async () => {
      getAccountScopedUser.mockResolvedValue({
        current_account: { id: 321, uuid: ROUTE_UUID },
      });

      const context = buildContext({
        multiAccountEnabled: true,
        sessionAccountId: 7,
        accountContextId: '321',
      });

      await expect(resolveAccountUuid(context)).resolves.toBe(ROUTE_UUID);
      await expect(resolveAccountUuid(context)).resolves.toBe(ROUTE_UUID);

      expect(getAccountScopedUser).toHaveBeenCalledTimes(1);
    });

    it('never uses the numeric accountContextId as the connect account_id', async () => {
      getAccountScopedUser.mockResolvedValueOnce({
        current_account: { id: 321, uuid: ROUTE_UUID },
      });

      const context = buildContext({
        multiAccountEnabled: true,
        sessionAccountId: 7,
        accountContextId: '321',
      });

      const uuid = await resolveAccountUuid(context);

      expect(uuid).toBe(ROUTE_UUID);
      expect(uuid).not.toBe('321');
      expect(uuid).not.toBe(321);
    });
  });

  it('treats multiAccountEnabled=null as single-account mode', async () => {
    const context = buildContext({
      multiAccountEnabled: null,
      sessionAccountId: 7,
      accountContextId: '321',
    });
    context.state.featureFlags.multiAccountEnabled = null;

    await expect(resolveAccountUuid(context)).resolves.toBe(SESSION_UUID);
    expect(getAccountScopedUser).not.toHaveBeenCalled();
  });

  it('returns null when no session account UUID is available', async () => {
    const context = {
      state: {
        featureFlags: { multiAccountEnabled: false },
        user: {},
      },
      getters: { accountContextId: null },
    };

    await expect(resolveAccountUuid(context)).resolves.toBeNull();
  });
});
