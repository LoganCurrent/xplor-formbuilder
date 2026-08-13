/**
 * Build the inbox WebSocket connect URL with encoded query parameters.
 *
 * @param {{
 *   baseUrl: string,
 *   idToken: string,
 *   accountUuid: string,
 *   isSuperUser: boolean,
 * }} params
 * @returns {string}
 */
export function buildConnectUrl({
  baseUrl,
  idToken,
  accountUuid,
  isSuperUser,
}) {
  const url = new URL(baseUrl);

  url.searchParams.set('token', idToken);
  url.searchParams.set('account_id', accountUuid);

  if (isSuperUser) {
    url.searchParams.set('is_super_user', 'true');
  }

  return url.toString();
}
