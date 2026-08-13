// Guard shared by the URL-aware account selectors (BTQ2-145 / T79): true when
// `multiAccountEnabled` is on, the route names a non-empty account id that
// differs from the session account, and the cached `routeAccountUser` profile
// matches that route id.
function hasMatchingRouteAccountUser(state) {
  return (
    Boolean(state.featureFlags?.multiAccountEnabled) &&
    state.routeAccountId != null &&
    state.routeAccountId !== '' &&
    String(state.routeAccountId) !==
      String(state.user?.current_account?.id ?? '') &&
    state.routeAccountUser?.current_account != null &&
    String(state.routeAccountUser.current_account.id) ===
      String(state.routeAccountId)
  );
}

// URL-aware context account: the route account's `current_account` when the
// guard above passes, otherwise the session `current_account`. Pure (same
// style as `applyAccountScope`) so it unit tests without a live store.
export function resolveContextAccount(state) {
  if (hasMatchingRouteAccountUser(state)) {
    return state.routeAccountUser.current_account;
  }
  return state.user?.current_account ?? null;
}

// URL-aware vendor data under the same guard as `resolveContextAccount`.
// Returns the route account's vendor data when the guard passes, or null when
// the route profile has none — no session fallback so each tab stays isolated.
export function resolveContextAccountVendorData(state) {
  if (hasMatchingRouteAccountUser(state)) {
    return state.routeAccountUser.current_account_vendor_data ?? null;
  }
  return state.user?.current_account_vendor_data ?? null;
}

export default {
  isHQ(state) {
    return resolveContextAccount(state)?.franchise ?? false;
  },
  isSingleLocationBusiness(state) {
    return (
      !resolveContextAccount(state).franchise &&
      !resolveContextAccount(state).is_child
    );
  },
  currentUserActiveVendor(state) {
    let vendor = null;
    if (resolveContextAccount(state)?.active_vendors?.[0] === 'marianatek') {
      vendor = 'marianatek';
    } else if (
      resolveContextAccount(state)?.active_vendors?.[0] === 'mindbody'
    ) {
      vendor = 'mindbody';
    } else if (resolveContextAccount(state)?.active_vendors?.[0] === 'pike13') {
      vendor = 'pike13';
    } else if (resolveContextAccount(state)?.active_vendors?.[0] === 'membr') {
      vendor = 'membr';
    } else if (
      resolveContextAccount(state)?.active_vendors?.[0] ===
      'field_services_sandbox'
    ) {
      vendor = 'field_services_sandbox';
    } else if (
      resolveContextAccount(state)?.active_vendors?.[0] === 'fieldedge'
    ) {
      vendor = 'fieldedge';
    }
    return vendor;
  },
  isMT(state) {
    return resolveContextAccount(state).active_vendors[0] === 'marianatek';
  },
  isPike13(state) {
    return resolveContextAccount(state).active_vendors[0] === 'pike13';
  },
  isMBO(state) {
    return resolveContextAccount(state).active_vendors[0] === 'mindbody';
  },

  currentTimezone(state) {
    return resolveContextAccount(state)?.timezone || null;
  },
  vendor(state) {
    return resolveContextAccount(state).active_vendors[0] || 'brandbot';
  },
  isUIAVendor(state) {
    // URL-aware via resolveContextAccountVendorData so showBilling's UIA gate
    // and active_vendors check resolve from the same account (BTQ2-146 / BTQ2-147).
    return resolveContextAccountVendorData(state)?.is_uia_vendor || false;
  },
  isDevAccount(state) {
    // eslint-disable-next-line max-len
    return resolveContextAccount(state)?.is_developer_account || false;
  },
  isLoggedIn(state) {
    return !state.anonymous && state.isLoggedIn;
  },
  isConfirmed(state) {
    return state.user.confirmed;
  },
  isLoading(state) {
    return state.loading;
  },
  isOnboarded(state) {
    return state.user.onboarded;
  },
  token(state) {
    return state.access_token;
  },
  isStaff(state) {
    // Deprecated. Please use more explicit isBrandBotAdmin
    return state.user.is_super;
  },
  isBrandBotAdmin(state) {
    return state.user.is_super;
  },
  isCampaignSuperUser(state) {
    // These users have access to extended campaign features such as...
    const CAMPAIGN_SUPER_USER_IDS = [
      2414, // jonm@aqua-tots.com
      2560, // julies@aqua-tots.com
      2867, // michelle@brandbot.com
      3369, // ariana@thebarrecode.com
      3463, // matt@shred415.com
      3468, // ashley@cityrow.com
      3992, // joseph@gocyclenow.com
      4190, // metrodetroit@thebarrecode.com
      4698, // jdellavalle@gocyclenow.com
      4758, // bostonpilatesplus@gmail.com
      5196, // sally@evolutionpoweryoga.com
      5266, // stefk@evolutionpoweryoga.com
      5294, // kyla@foxybox.ca
      5295, // nickstaples@zenergycycling.com
      5708, // theresa@powertrainsi.com
      5935, // ashley@modoyoga.com
      6252, // carson@shred415.com
    ];
    return CAMPAIGN_SUPER_USER_IDS.includes(state.user.id);
  },

  //
  // rebrand stuff
  toCanonicalUrl() {
    return null;
  },
  brandHost(state) {
    if (state.isDev) return null;
    if (window.location.host.includes('uat.brandbot.cloud')) return null;
    if (window.location.host.includes('uat-staging.brandbot.cloud'))
      return null;
    return resolveContextAccountVendorData(state)?.cannonical_uri_name || null;
    // || "connect-xplorapps-io.brandbot.cloud";
    // "connect.-xplorapps.io"
    // "192.168.1.85:8080";
  },
  brandLogo(state) {
    return (
      resolveContextAccountVendorData(state)?.logo_link ||
      '/static/xplor-logo.svg'
    );
  },
  brandName(state) {
    return resolveContextAccountVendorData(state)?.brand_name || 'BrandBot';
  },
  brandIntercomId(state) {
    return resolveContextAccountVendorData(state)?.intercom_link || null;
  },
  activeVendor(state) {
    return resolveContextAccountVendorData(state)?.vendor;
  },
  activeVendorDisplayName(state) {
    return resolveContextAccountVendorData(state)?.vendor_display_name;
  },
  currentAccountSubdomain(state) {
    return JSON.parse(resolveContextAccount(state).metadata).subdomain;
  },
  showBilling(state, getters) {
    if (getters.isUIAVendor) {
      const activeVendors = resolveContextAccount(state)?.active_vendors;
      if (
        activeVendors?.includes('zingfit') ||
        activeVendors?.includes('zingfit-uia')
      ) {
        return true;
      }
      return false;
    }
    return true;
  },
  hqAdminPermission(state) {
    const franchise = resolveContextAccount(state)?.franchise;
    const hq_admin = state.user?.is_hq_admin;
    return franchise || hq_admin;
  },
  featureFlagHQMapping(state) {
    return state.featureFlagSettings.hqDataMapping;
  },
  liveStreamManagerEnabled(state) {
    const vendor = resolveContextAccountVendorData(state)?.vendor;
    if (
      vendor === 'marianatek' ||
      vendor === 'mindbody' ||
      vendor === 'zingfit' ||
      vendor === 'zingfit-uia' ||
      vendor === 'pike13'
    ) {
      return true;
    }
    return false;
  },
  featureFlagSkippedCampaignStat(state) {
    return state.featureFlagSettings.SkippedCampaignStat;
  },
  featureFlags(state) {
    return state.featureFlags;
  },
  campaignsToAutomationsText(state, getters) {
    return getters.featureFlags.automationsDropdownMenu
      ? 'Automations'
      : 'Auto-Campaigns';
  },
  growthHubURL() {
    return process.env.VUE_APP_GROWTH_HUB_URL;
  },
  ConditionsForms(state) {
    return state.conditionsForms;
  },
  ConditionsWaiver(state) {
    return state.conditionsWaiver;
  },

  currentAccount(state) {
    return resolveContextAccount(state);
  },

  // URL-aware whole account object (BTQ2-145 / T79). Since BTQ2-146 / T80,
  // `currentAccount` above resolves through the same helper; this getter stays
  // as an explicit alias for consumers that migrated early.
  contextAccount(state) {
    return resolveContextAccount(state);
  },

  // URL-aware whole user payload (sibling of `contextAccount`): the route
  // account's user profile (`routeAccountUser`) when the guard passes, otherwise
  // the session `user`. Readers that render the full user object (e.g. the admin
  // debug dump) should consume this so the displayed context matches an action
  // scoped via `accountContextId`.
  contextUser(state) {
    if (hasMatchingRouteAccountUser(state)) {
      return state.routeAccountUser;
    }
    return state.user;
  },

  // Per-tab account scope synced from `route.params.account_id` (BTQ2-98 / T46).
  // Null unless we are on an account-prefixed route.
  routeAccountId(state) {
    return state.routeAccountId ?? null;
  },

  // Authoritative account id for data scope and ConfigCat targeting. When
  // `multiAccountEnabled` is on and the tab is on an account-prefixed route,
  // the URL account wins so two tabs on different `/{account_id}/…` URLs stay
  // isolated. With the flag off (or before a route account is known) we keep
  // today's session `current_account` authority. Shared getters/readers should
  // consume this instead of `state.user.current_account.id` for scoping.
  accountContextId(state) {
    if (
      state.featureFlags?.multiAccountEnabled &&
      state.routeAccountId != null &&
      state.routeAccountId !== ''
    ) {
      return state.routeAccountId;
    }
    return state.user?.current_account?.id ?? null;
  },

  // UUID of the URL-aware context account (BTQ2-145 / T79), or null when no
  // account context is known.
  accountContextUuid(state) {
    return resolveContextAccount(state)?.uuid ?? null;
  },

  // Accessible accounts from `GET users/memberships` (Linear T52).
  memberships(state) {
    return state.memberships ?? [];
  },

  enableUtmFormFieldsStatus(state) {
    const parsedMetadata = JSON.parse(resolveContextAccount(state)?.metadata);

    if (parsedMetadata?.add_on_configuration) {
      return parsedMetadata.add_on_configuration.enable_utm_form_fields;
    }
    return false;
  },
  userPreferences(state) {
    return state.userPreferences;
  },
};
