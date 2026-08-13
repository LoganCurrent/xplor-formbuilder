import { shallowMount } from '@vue/test-utils';
import ConditionsSidebar from '@/components/Contacts/ContactLists/Conditions/UIA/ConditionsSidebar.vue';
import RuleSummaryRow from '@/components/Contacts/ContactLists/Conditions/UIA/Summaries/RuleSummaryRow.vue';
import * as api from '@/api';
import { isUIAStepVisibleInSummary } from '@/api/uia';
import { createDefaultMocks } from 'tests/test-helpers';
import flushPromises from 'flush-promises';
import { nextTick } from 'vue';

jest.mock('@/api', () => ({
  applyTemplateProperties: jest.fn(),
  saveSmartRule: jest.fn(),
}));

describe('UIA ConditionsSidebar.vue', () => {
  const uiaRule = {
    __id: 'rule-1',
    condition: {
      name: 'UI CDP Timeframe condition',
      icon_url: '/icon.png',
      template_uuid: '00d79003-09ec-4ecd-bfc8-1bef633257bc',
      template_version_uuid: 'e248aa9d-28d7-4fde-bba0-182774a0122a',
      steps: [
        {
          __id: 'hidden-step',
          name: 'Event type',
          type: 'radio',
          hidden: true,
          optional: false,
        },
        {
          __id: 'optional-step',
          name: 'Which Visits?',
          type: 'radio',
          hidden: false,
          optional: true,
          included: true,
        },
        {
          __id: 'required-step',
          name: 'When did they create a profile',
          type: 'timeframe',
          hidden: false,
          optional: false,
        },
      ],
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    api.applyTemplateProperties.mockImplementation((rules) =>
      Promise.resolve(rules)
    );
  });

  async function mountSidebarWithRule(rule = uiaRule) {
    const mocks = createDefaultMocks({
      featureFlags: { newCustomAutomationSegment: true },
    });
    const wrapper = shallowMount(ConditionsSidebar, {
      props: {
        contact_list_ref: { id: 1, rule: [rule] },
      },
      global: {
        ...mocks.global,
        stubs: {
          ...mocks.global.stubs,
          ConditionsSidebarWrapper: {
            template: '<div><slot /></div>',
          },
          SidebarFooter: true,
          AddAnotherConditionButton: true,
          ConditionsSelection: true,
          BrandBotSummary: true,
        },
      },
    });
    await flushPromises();
    await nextTick();
    return wrapper;
  }

  async function mountSidebar() {
    return mountSidebarWithRule();
  }

  it('shows included optional steps in rule summary alongside required steps', async () => {
    const wrapper = await mountSidebar();

    const summaryRows = wrapper.findAllComponents(RuleSummaryRow);
    expect(summaryRows).toHaveLength(2);
    expect(summaryRows[0].props('step').__id).toBe('optional-step');
    expect(summaryRows[1].props('step').__id).toBe('required-step');
  });

  it('omits unchecked optional steps from rule summary via isUIAStepVisibleInSummary', async () => {
    const omittedOptionalStep = {
      ...uiaRule.condition.steps.find((s) => s.__id === 'optional-step'),
      included: false,
    };
    const requiredStep = uiaRule.condition.steps.find(
      (s) => s.__id === 'required-step'
    );

    expect(isUIAStepVisibleInSummary(omittedOptionalStep)).toBe(false);
    expect(isUIAStepVisibleInSummary(requiredStep)).toBe(true);

    const ruleWithOmittedOptional = {
      ...uiaRule,
      condition: {
        ...uiaRule.condition,
        steps: uiaRule.condition.steps.map((step) =>
          step.__id === 'optional-step' ? omittedOptionalStep : step
        ),
      },
    };

    const wrapper = await mountSidebarWithRule(ruleWithOmittedOptional);

    expect(wrapper.vm.isUIAStepVisibleInSummary(omittedOptionalStep)).toBe(
      false
    );
    expect(wrapper.vm.isUIAStepVisibleInSummary(requiredStep)).toBe(true);

    const summaryRows = wrapper.findAllComponents(RuleSummaryRow);
    expect(summaryRows).toHaveLength(1);
    expect(summaryRows[0].props('step').__id).toBe('required-step');

    wrapper.unmount();
  });

  it('still omits hidden steps from rule summary', async () => {
    const wrapper = await mountSidebar();

    const renderedStepIds = wrapper
      .findAllComponents(RuleSummaryRow)
      .map((row) => row.props('step').__id);

    expect(renderedStepIds).not.toContain('hidden-step');
  });
});
