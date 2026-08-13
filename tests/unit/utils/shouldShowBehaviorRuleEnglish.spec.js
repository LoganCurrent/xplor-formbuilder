import { shouldShowBehaviorRuleEnglish } from '@/utils/shouldShowBehaviorRuleEnglish';

describe('shouldShowBehaviorRuleEnglish', () => {
  const baseItem = (overrides = {}) => ({
    time_rule: { choice: 'behavior' },
    behavior_rule: {
      rule: [
        {
          condition: {
            uuid: '82584fc8-ba77-4f57-982a-68f8a52828cb',
            quick: true,
          },
        },
      ],
    },
    ...overrides,
  });

  it('returns false when choice is relative', () => {
    expect(
      shouldShowBehaviorRuleEnglish(
        baseItem({ time_rule: { choice: 'relative' } })
      )
    ).toBe(false);
  });

  it('returns false when rule is missing or empty', () => {
    expect(
      shouldShowBehaviorRuleEnglish(baseItem({ behavior_rule: { rule: null } }))
    ).toBe(false);
    expect(
      shouldShowBehaviorRuleEnglish(baseItem({ behavior_rule: { rule: [] } }))
    ).toBe(false);
  });

  it('returns true for UIA template-driven conditions', () => {
    expect(
      shouldShowBehaviorRuleEnglish(
        baseItem({
          behavior_rule: {
            rule: [
              {
                condition: {
                  template_uuid: 't1',
                  template_version_uuid: 'v1',
                  quick: true,
                },
              },
            ],
          },
        })
      )
    ).toBe(true);
  });

  it('returns true for persisted UIA shape (uuid UIA / vendor template)', () => {
    expect(
      shouldShowBehaviorRuleEnglish(
        baseItem({
          behavior_rule: {
            rule: [{ condition: { uuid: 'UIA', quick: true } }],
          },
        })
      )
    ).toBe(true);
    expect(
      shouldShowBehaviorRuleEnglish(
        baseItem({
          behavior_rule: {
            rule: [
              {
                condition: {
                  vendor_condition_template_uuid: 'x',
                  quick: true,
                },
              },
            ],
          },
        })
      )
    ).toBe(true);
  });

  it('returns false for legacy quick-only brandbot when not UIA', () => {
    expect(shouldShowBehaviorRuleEnglish(baseItem())).toBe(false);
  });

  it('returns true for non-quick custom rules', () => {
    expect(
      shouldShowBehaviorRuleEnglish(
        baseItem({
          behavior_rule: {
            rule: [
              {
                condition: {
                  uuid: '82584fc8-ba77-4f57-982a-68f8a52828cb',
                  quick: false,
                },
              },
            ],
          },
        })
      )
    ).toBe(true);
  });
});
