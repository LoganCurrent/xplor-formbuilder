import axios from 'axios';
import { getAuthHeader } from '@/auth/authHeader';
import type {
  BrandScopedAccountsResponse,
  FetchBrandScopedAccountsParams,
} from './types/accounts.brandScoped.api.types';

function getApiUrl(): string | undefined {
  return process.env.VUE_APP_API_URL;
}

/**
 * Serialize the brand selector + pagination into the `brand[<form>]=…` query the
 * endpoint expects. Exactly one selector form is emitted, preferring the
 * BrandBot-native `account_id` returned by the handshake in `brand_context`.
 */
export function buildBrandScopedAccountsQuery({
  brand,
  limit,
  offset,
}: FetchBrandScopedAccountsParams): string {
  const search = new URLSearchParams();
  if (brand.account_id !== undefined && brand.account_id !== null) {
    search.set('brand[account_id]', String(brand.account_id));
  } else if (brand.uuid) {
    search.set('brand[uuid]', brand.uuid);
  } else if (brand.xas_acct) {
    search.set('brand[xas_acct]', brand.xas_acct);
  }
  if (limit !== undefined) {
    search.set('limit', String(limit));
  }
  if (offset !== undefined) {
    search.set('offset', String(offset));
  }
  return search.toString();
}

/**
 * Fetch the accounts the authenticated user can access within a brand (HQ tree).
 *
 * Uses plain `axios` (not `authAxios`) on purpose: `authAxios` rewrites `v2/…`
 * paths onto `v2/accounts/{routeAccountId}/…` when multi-account scoping is on,
 * which would corrupt this collection route into
 * `v2/accounts/{id}/accounts`. The Passport bearer is attached explicitly.
 */
export async function fetchBrandScopedAccounts(
  params: FetchBrandScopedAccountsParams
): Promise<BrandScopedAccountsResponse> {
  const query = buildBrandScopedAccountsQuery(params);
  const response = await axios.get<BrandScopedAccountsResponse>(
    `${getApiUrl()}v2/accounts?${query}`,
    { headers: getAuthHeader() }
  );
  return response.data;
}
