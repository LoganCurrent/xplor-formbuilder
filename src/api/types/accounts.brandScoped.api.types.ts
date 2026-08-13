/** Brand-scoped account list (`GET /api/v2/accounts`) — Bridge account switcher. */

/** One account the caller may access within the requested brand (HQ tree). */
export interface BrandScopedAccount {
  account_id: number;
  /** Account's XAS UUID; Bridge prefers this when both identifiers are present. */
  xas_acct?: string;
  /** `vendor:id` identifier (e.g. `brandbot:1002`). */
  av_and_id?: string;
  label: string;
  /** Optional muted secondary line (e.g. address); also searchable in the chooser. */
  extra?: string;
  is_hq?: boolean;
  permission?: string;
  [key: string]: unknown;
}

/** Brand (HQ) context echoed back by the endpoint. */
export interface BrandScopedAccountsBrandContext {
  account_id: number;
  xas_acct?: string;
  name?: string;
  [key: string]: unknown;
}

export interface BrandScopedAccountsPagination {
  limit: number;
  offset: number;
  /** Total accessible accounts across all pages — the authority for "no access". */
  total: number;
}

export interface BrandScopedAccountsResponse {
  accounts: BrandScopedAccount[];
  brand_context?: BrandScopedAccountsBrandContext;
  pagination: BrandScopedAccountsPagination;
}

/** Exactly one brand selector form is required by the endpoint. */
export interface BrandSelector {
  account_id?: number | string;
  uuid?: string;
  xas_acct?: string;
}

export interface FetchBrandScopedAccountsParams {
  brand: BrandSelector;
  limit?: number;
  offset?: number;
}
