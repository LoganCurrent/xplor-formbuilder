import {
  slugToTab,
  tabToSlug,
  settingsPath,
  isLegacySlug,
} from '@/utils/settingsTabSlugs';

describe('settingsTabSlugs', () => {
  describe('tabToSlug', () => {
    it.each([
      ['profile', 'company_profile'],
      ['franchisees', 'child_accounts'],
      ['franchise_mapping', 'product_mapping'],
      ['groups', 'user_groups'],
      ['feature_flag', 'feature_toggles'],
    ])('maps internal tab %s to URL slug %s', (tab, slug) => {
      expect(tabToSlug(tab)).toBe(slug);
    });

    it('returns the tab unchanged when no friendly slug is defined', () => {
      expect(tabToSlug('team')).toBe('team');
      expect(tabToSlug('admin_onboarding')).toBe('admin_onboarding');
    });
  });

  describe('slugToTab', () => {
    it.each([
      ['company_profile', 'profile'],
      ['child_accounts', 'franchisees'],
      ['product_mapping', 'franchise_mapping'],
      ['user_groups', 'groups'],
      ['feature_toggles', 'feature_flag'],
    ])('maps URL slug %s to internal tab %s', (slug, tab) => {
      expect(slugToTab(slug)).toBe(tab);
    });

    it.each([
      ['profile', 'profile'],
      ['franchisees', 'franchisees'],
      ['franchise_mapping', 'franchise_mapping'],
      ['groups', 'groups'],
      ['feature_flag', 'feature_flag'],
    ])('still resolves legacy slug %s to internal tab %s', (slug, tab) => {
      expect(slugToTab(slug)).toBe(tab);
    });
  });

  describe('settingsPath', () => {
    it.each([
      ['profile', '/settings/company_profile'],
      ['franchisees', '/settings/child_accounts'],
      ['franchise_mapping', '/settings/product_mapping'],
      ['groups', '/settings/user_groups'],
      ['feature_flag', '/settings/feature_toggles'],
    ])('builds settings path for tab %s', (tab, path) => {
      expect(settingsPath(tab)).toBe(path);
    });

    it('builds company brand settings path', () => {
      expect(settingsPath('company_brand')).toBe('/settings/company_brand');
    });
  });

  describe('isLegacySlug', () => {
    it.each(['profile', 'franchisees', 'franchise_mapping', 'groups', 'feature_flag'])(
      'identifies %s as a legacy slug',
      (slug) => {
        expect(isLegacySlug(slug)).toBe(true);
      }
    );

    it('does not flag friendly slugs as legacy', () => {
      expect(isLegacySlug('company_profile')).toBe(false);
      expect(isLegacySlug('product_mapping')).toBe(false);
    });
  });
});
