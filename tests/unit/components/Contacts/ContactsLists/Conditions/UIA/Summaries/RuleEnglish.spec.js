import { mount, shallowMount } from '@vue/test-utils';
import RuleEnglish from '@/components/Contacts/ContactLists/Conditions/UIA/Summaries/RuleEnglish.vue';
import * as api from '@/api';
import flushPromises from 'flush-promises';
import RuleSummaryRow from '@/components/Contacts/ContactLists/Conditions/UIA/Summaries/RuleSummaryRow.vue';
import BrandBotSummary from '@/components/Contacts/ContactLists/Conditions/UIA/Summaries/BrandBotSummary.vue';

// Mock the API call
jest.mock('@/api', () => ({
  applyTemplateProperties: jest.fn(),
}));

describe('RuleEnglish', () => {
  let mockRule;

  beforeEach(() => {
    mockRule = [
      {
        __id: 1,
        condition: {
          name: 'UIA Condition',
          icon_url: 'https://example.com/icon.png',
          uuid: '550e8400-e29b-41d4-a716-446655440000',
          steps: [
            {
              step: 1,
              type: 'radio',
              external_id: 'communication_preference',
              selected_option: {
                value: true,
                option_id: 1,
                display_name: 'Subscribed',
              },
            },
            { __id: 'step2', title: 'Step 2' },
          ],
          template_uuid: '550e8400-e29b-41d4-b213-446655440014',
          template_version_uuid: '550e8400-e29b-41d4-a716-666655440000',
        },
      },
      {
        __id: 2,
        condition: {
          name: 'Legacy Condition',
          icon_url: 'https://example.com/icon2.png',
          uuid: '550e8400-e29b-41d4-a716-446655440000',
        },
      },
    ];

    // Mock the API response to return what was passed to it
    api.applyTemplateProperties.mockImplementation((ruleList) =>
      Promise.resolve(ruleList)
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('Renders legacy and UIA condition rules properly', async () => {
    const wrapper = mount(RuleEnglish, {
      propsData: {
        rule: mockRule,
        enrollment: {},
      },
    });

    await flushPromises();
    const legacyRules = wrapper.findAllComponents(BrandBotSummary);
    const uiaRules = wrapper.findAllComponents(RuleSummaryRow);
    expect(uiaRules.length).toBe(2);
    expect(uiaRules.at(0).text()).not.toContain('no summary yet');
    expect(legacyRules.length).toBe(1);
    expect(legacyRules.at(0).text()).toContain('no summary yet');
  });

  it('does not render when rule is null or undefined', () => {
    const wrapper = shallowMount(RuleEnglish, {
      propsData: {
        rule: null,
        enrollment: {},
      },
    });

    expect(wrapper.find('.conditions-container').exists()).toBe(false);
  });

  it('omits hidden UIA steps from summary rows', async () => {
    const rulesWithHidden = [
      {
        __id: 'rule-hidden',
        condition: {
          name: 'UIA With Hidden',
          icon_url: 'https://example.com/icon.png',
          template_uuid: '550e8400-e29b-41d4-b213-446655440014',
          template_version_uuid: '550e8400-e29b-41d4-a716-666655440000',
          steps: [
            {
              __id: 'st-hidden',
              type: 'radio',
              hidden: true,
              name: 'Hidden step',
              options: [{ option_id: 1, display_name: 'Is' }],
              default: { option_id: 1 },
            },
            {
              __id: 'st-visible',
              type: 'radio',
              name: 'Visible step',
              options: [{ option_id: 2, display_name: 'Is Not' }],
              default: { option_id: 2 },
            },
          ],
        },
      },
    ];
    api.applyTemplateProperties.mockResolvedValue(rulesWithHidden);

    const wrapper = mount(RuleEnglish, {
      propsData: {
        rule: rulesWithHidden,
        enrollment: {},
      },
    });

    await flushPromises();
    await wrapper.vm.$nextTick();

    const rows = wrapper.findAllComponents(RuleSummaryRow);
    expect(rows.length).toBe(1);
    expect(rows.at(0).props('step').__id).toBe('st-visible');
  });

  it('omits unchecked optional UIA steps from summary rows', async () => {
    const rulesWithOptional = [
      {
        __id: 'rule-optional',
        condition: {
          name: 'UIA With Optional',
          icon_url: 'https://example.com/icon.png',
          template_uuid: '550e8400-e29b-41d4-b213-446655440014',
          template_version_uuid: '550e8400-e29b-41d4-a716-666655440000',
          steps: [
            {
              __id: 'st-required',
              type: 'timeframe',
              name: 'When',
              optional: false,
              default: { option: 'within_the_last', value: [5] },
            },
            {
              __id: 'st-optional-omitted',
              type: 'radio',
              name: 'Which visits',
              optional: true,
              included: false,
              options: [{ option_id: 'all', display_name: 'All' }],
              default: { option_id: 'all' },
            },
            {
              __id: 'st-optional-included',
              type: 'radio',
              name: 'Filter by',
              optional: true,
              included: true,
              options: [{ option_id: 'any', display_name: 'Any' }],
              default: { option_id: 'any' },
            },
          ],
        },
      },
    ];
    api.applyTemplateProperties.mockResolvedValue(rulesWithOptional);

    const wrapper = mount(RuleEnglish, {
      propsData: {
        rule: rulesWithOptional,
        enrollment: {},
      },
    });

    await flushPromises();
    await wrapper.vm.$nextTick();

    const rows = wrapper.findAllComponents(RuleSummaryRow);
    expect(rows.length).toBe(2);
    expect(rows.at(0).props('step').__id).toBe('st-required');
    expect(rows.at(1).props('step').__id).toBe('st-optional-included');
  });
});
