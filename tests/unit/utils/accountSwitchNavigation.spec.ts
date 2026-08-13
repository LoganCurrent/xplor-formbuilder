import {
  buildAccountSwitchTarget,
  DEFAULT_ACCOUNT_PATH,
  routeHasResourceParams,
} from '@/utils/accountSwitchNavigation';
import {
  isSettingsTabDenied,
  settingsTabSlugFromPath,
} from '@/utils/settingsAccess';

describe('routeHasResourceParams', () => {
  it.each([
    [{ account_id: '7' }, false],
    [{ account_id: '7', tab: 'billing' }, false],
    [{ account_id: '7', tab: 'product_mapping', type: 'memberships' }, false],
    [{ pathMatch: ['7', 'campaigns'] }, false],
    [{ account_id: '7', pathMatch: ['campaigns'] }, false],
    [{ account_id: '7', id: '99' }, true],
    [{ account_id: '7', invoiceId: 'inv-1' }, true],
    [{}, false],
    [null, false],
  ])('%j → %s', (params, expected) => {
    expect(routeHasResourceParams(params)).toBe(expected);
  });
});

describe('settingsAccess', () => {
  it.each([
    ['/settings/billing', 'billing'],
    ['/settings/product_mapping/memberships', 'product_mapping'],
    ['/campaigns', null],
  ])('settingsTabSlugFromPath(%j) → %j', (path, expected) => {
    expect(settingsTabSlugFromPath(path)).toBe(expected);
  });

  it.each([
    [
      'product_mapping',
      { isHQ: false, currentUserActiveVendor: 'marianatek' },
      true,
    ],
    [
      'product_mapping',
      { isHQ: true, currentUserActiveVendor: 'marianatek' },
      false,
    ],
    ['product_mapping', { isUIAVendor: true, isHQ: true }, true],
    ['feature_toggles', { isBrandBotAdmin: false }, true],
    ['billing', { isHQ: false, currentUserActiveVendor: 'marianatek' }, false],
  ])('isSettingsTabDenied(%s) → %s', (tab, ctx, expected) => {
    expect(isSettingsTabDenied(tab, ctx)).toBe(expected);
  });
});

describe('buildAccountSwitchTarget', () => {
  it('preserves safe listing paths under the new account id', () => {
    expect(buildAccountSwitchTarget(42, '/campaigns')).toBe('/42/campaigns');
    expect(buildAccountSwitchTarget(42, '/7/campaigns')).toBe('/42/campaigns');
    expect(
      buildAccountSwitchTarget(42, '/7/settings/billing', {
        hasResourceParams: routeHasResourceParams({
          account_id: '7',
          tab: 'billing',
        }),
      })
    ).toBe('/42/settings/billing');
  });

  it.each([
    ['/7/campaigns/99', { hasResourceParams: true }],
    ['/7/upgrade', {}],
    ['/login', {}],
    ['/7', {}],
    ['', {}],
    ['/campaigns', { isAccountScopedTarget: () => false }],
    [
      '/7/settings/product_mapping',
      {
        settingsAccess: {
          isHQ: false,
          currentUserActiveVendor: 'marianatek',
        },
      },
    ],
  ])('defaults to dashboard for %s', (path, options) => {
    expect(buildAccountSwitchTarget(42, path, options)).toBe(
      `/42${DEFAULT_ACCOUNT_PATH}`
    );
  });

  it('preserves settings tabs the target account can open', () => {
    expect(
      buildAccountSwitchTarget(42, '/7/settings/product_mapping', {
        settingsAccess: { isHQ: true, currentUserActiveVendor: 'marianatek' },
      })
    ).toBe('/42/settings/product_mapping');
  });

  it('preserves the path when the probe confirms it resolves', () => {
    const isAccountScopedTarget = jest.fn().mockReturnValue(true);
    expect(
      buildAccountSwitchTarget(42, '/campaigns', { isAccountScopedTarget })
    ).toBe('/42/campaigns');
    expect(isAccountScopedTarget).toHaveBeenCalledWith('/42/campaigns');
  });
});
