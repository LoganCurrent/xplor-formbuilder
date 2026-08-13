import { hasRefreshableEntryRuleProductNames } from '@/utils/campaignEntryRuleProducts';

const MT_MADE_A_PURCHASE_UUID = '37a361cc-ded7-48b6-9d70-1c4b7aa08284';
const HAS_MEMBERSHIP_UUID = '0567f82c-bd39-4850-b4f0-715fe8c8009d';

describe('hasRefreshableEntryRuleProductNames', () => {
  const madeAPurchaseCondition = (overrides = {}) => ({
    condition: {
      name: 'Made a purchase',
      uuid: MT_MADE_A_PURCHASE_UUID,
      unique: false,
    },
    all_purchase_types: false,
    purchase_option: 'specific',
    purchases: [{ id: 14694, name: 'Socks' }],
    ...overrides,
  });

  it('returns true when rule has MT specific purchase products', () => {
    expect(
      hasRefreshableEntryRuleProductNames([madeAPurchaseCondition()])
    ).toBe(true);
  });

  it('returns true when purchase_option is omitted for specific products', () => {
    expect(
      hasRefreshableEntryRuleProductNames([
        madeAPurchaseCondition({ purchase_option: undefined }),
      ])
    ).toBe(true);
  });

  it('returns false when purchase_option is any', () => {
    expect(
      hasRefreshableEntryRuleProductNames([
        madeAPurchaseCondition({ purchase_option: 'any', purchases: [] }),
      ])
    ).toBe(false);
  });

  it('returns false when all_purchase_types is true even with product ids', () => {
    expect(
      hasRefreshableEntryRuleProductNames([
        madeAPurchaseCondition({
          all_purchase_types: true,
          purchase_option: 'specific',
          purchases: [{ id: 14694, name: 'Socks' }],
        }),
      ])
    ).toBe(false);
  });

  it('returns false when specific purchase has no product ids', () => {
    expect(
      hasRefreshableEntryRuleProductNames([
        madeAPurchaseCondition({ purchases: [] }),
      ])
    ).toBe(false);
  });

  it('returns false for non purchase conditions', () => {
    expect(
      hasRefreshableEntryRuleProductNames([
        {
          condition: {
            name: 'Has a Membership',
            uuid: HAS_MEMBERSHIP_UUID,
            unique: false,
          },
        },
      ])
    ).toBe(false);
  });

  it('returns false when rule is empty or missing', () => {
    expect(hasRefreshableEntryRuleProductNames(null)).toBe(false);
    expect(hasRefreshableEntryRuleProductNames([])).toBe(false);
  });

  it('parses JSON string rules', () => {
    expect(
      hasRefreshableEntryRuleProductNames(
        JSON.stringify([madeAPurchaseCondition()])
      )
    ).toBe(true);
  });
});
