const TAB_TO_SLUG = {
  profile: 'company_profile',
  franchisees: 'child_accounts',
  franchise_mapping: 'product_mapping',
  groups: 'user_groups',
  feature_flag: 'feature_toggles',
};

const SLUG_TO_TAB = Object.fromEntries(
  Object.entries(TAB_TO_SLUG).map(([tab, slug]) => [slug, tab])
);

const LEGACY_SLUGS = new Set(Object.keys(TAB_TO_SLUG));

export function tabToSlug(tab) {
  return TAB_TO_SLUG[tab] || tab;
}

export function slugToTab(slug) {
  if (SLUG_TO_TAB[slug]) {
    return SLUG_TO_TAB[slug];
  }

  if (LEGACY_SLUGS.has(slug)) {
    return slug;
  }

  return slug;
}

export function settingsPath(tab) {
  if (tab === 'company_brand') {
    return '/settings/company_brand';
  }

  return `/settings/${tabToSlug(tab)}`;
}

export function isLegacySlug(slug) {
  return LEGACY_SLUGS.has(slug);
}
