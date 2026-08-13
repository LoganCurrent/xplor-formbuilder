import { buildConnectUrl } from '@/utils/inbox-realtime/buildConnectUrl';

const BASE_URL = 'wss://inbox.example.com/connect';
const ACCOUNT_UUID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

describe('buildConnectUrl', () => {
  it.each([
    [
      'includes encoded token and account UUID',
      {
        baseUrl: BASE_URL,
        idToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',
        accountUuid: ACCOUNT_UUID,
        isSuperUser: false,
      },
      `${BASE_URL}?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9&account_id=${ACCOUNT_UUID}`,
    ],
    [
      'URL-encodes special characters in the token',
      {
        baseUrl: BASE_URL,
        idToken: 'token+with/special=chars&more',
        accountUuid: ACCOUNT_UUID,
        isSuperUser: false,
      },
      `${BASE_URL}?token=token%2Bwith%2Fspecial%3Dchars%26more&account_id=${ACCOUNT_UUID}`,
    ],
    [
      'URL-encodes special characters in the account UUID',
      {
        baseUrl: BASE_URL,
        idToken: 'plain-token',
        accountUuid: 'uuid+needs/encoding=',
        isSuperUser: false,
      },
      `${BASE_URL}?token=plain-token&account_id=uuid%2Bneeds%2Fencoding%3D`,
    ],
  ])('%s', (_label, params, expectedUrl) => {
    expect(buildConnectUrl(params)).toBe(expectedUrl);
  });

  it.each([
    ['omits is_super_user when false', false],
    ['omits is_super_user when explicitly falsy', null],
  ])('%s', (_label, isSuperUser) => {
    const url = buildConnectUrl({
      baseUrl: BASE_URL,
      idToken: 'token',
      accountUuid: ACCOUNT_UUID,
      isSuperUser,
    });

    expect(url).toBe(`${BASE_URL}?token=token&account_id=${ACCOUNT_UUID}`);
    expect(url).not.toContain('is_super_user');
  });

  it('appends is_super_user=true only for super users', () => {
    const url = buildConnectUrl({
      baseUrl: BASE_URL,
      idToken: 'token',
      accountUuid: ACCOUNT_UUID,
      isSuperUser: true,
    });

    expect(url).toBe(
      `${BASE_URL}?token=token&account_id=${ACCOUNT_UUID}&is_super_user=true`
    );
  });

  it('preserves an existing base URL path', () => {
    const url = buildConnectUrl({
      baseUrl: 'wss://inbox.example.com/v1/ws/connect',
      idToken: 'token',
      accountUuid: ACCOUNT_UUID,
      isSuperUser: false,
    });

    expect(url.startsWith('wss://inbox.example.com/v1/ws/connect?')).toBe(true);
  });
});
