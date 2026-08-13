import authAxios from './AuthAxios';
import type { ResponseMessage } from './types/accounts.integrations.api.types';
import type {
  GetCurrentUserResponse,
  GetMembershipsResponse,
  SwitchMembershipPayload,
  SwitchMembershipResponse,
  UpdateUserPayload,
} from './types/users.api.types';

export async function getCurrentUser() {
  const response = await authAxios.get<GetCurrentUserResponse>('user');
  localStorage.setItem('user', JSON.stringify(response.data.data));
  return response.data.data;
}

/**
 * Fetch the path-scoped user for a specific account (BTQ2-98 / T46), used to
 * validate the URL account (`good_standing`, memberships, profile) named in
 * `route.params.account_id`.
 *
 * The relative URL is intentionally pre-prefixed as `v2/accounts/{id}/user`:
 * AuthAxios (T47) must NOT prefix it again (no nested double prefix). This does
 * not touch localStorage/session state — plain `GET user` stays authoritative
 * for legacy last-used / session profile reads and stays on the v1 exclusion
 * list for the rewrite.
 */
export async function getAccountScopedUser(accountId: number | string) {
  const response = await authAxios.get<GetCurrentUserResponse>(
    `v2/accounts/${accountId}/user`
  );
  return response.data.data;
}

export async function updateUser(payload: UpdateUserPayload, userId: number) {
  const response = await authAxios.put<ResponseMessage>(
    `users/${userId}`,
    payload
  );
  return response.data;
}

export async function getMemberships() {
  const response =
    await authAxios.get<GetMembershipsResponse>('users/memberships');
  return response.data;
}

export async function switchMembership(payload: SwitchMembershipPayload) {
  const response = await authAxios.post<SwitchMembershipResponse>(
    'users/switch-membership',
    payload
  );
  return response.data;
}
