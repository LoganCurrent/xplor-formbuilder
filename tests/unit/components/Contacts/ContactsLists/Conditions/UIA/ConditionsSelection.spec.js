import { mount, shallowMount } from '@vue/test-utils';
import ConditionsSelection from '@/components/Contacts/ContactLists/Conditions/UIA/ConditionsSelection.vue';
import UiaOptionalStepAccordion from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/UiaOptionalStepAccordion.vue';
import UiaConditionStepField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/UiaConditionStepField.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import authAxios from '@/api/AuthAxios';
import * as api from '@/api';
import { UIASmartRule } from '@/api/uia';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';
import flushPromises from 'flush-promises';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getContactListsAvailableConditionTypesUIA: jest.fn(),
  getConditionTypeUIA: jest.fn(),
}));

function mountUiaConditionEditor(
  apiResponse,
  { shallow = false, editedRule = null, selectedCondition = null } = {}
) {
  api.getConditionTypeUIA.mockResolvedValue(apiResponse);
  const base = createDefaultMocks({
    featureFlags: {
      enableHorizontalConditionBuilder: false,
      newCustomAutomationSegment: true,
    },
  });
  const mountFn = shallow ? shallowMount : mount;
  return mountFn(ConditionsSelection, {
    props: { selectedCondition, editedRule },
    global: {
      ...base.global,
      stubs: {
        ...base.global.stubs,
        TimeFrameField: true,
        LoadingBox: true,
      },
    },
  });
}

async function loadUiaEditor(wrapper, selectedCondition) {
  await wrapper.setProps({ selectedCondition });
  await flushPromises();
  await nextTick();
  return wrapper;
}

describe('ConditionsSelection.vue', () => {
  let mocksOpts;

  const mockConditions = [
    {
      uuid: 'condition-1',
      name: 'Condition One',
      description: 'First condition',
      version_uuid: 'version-1',
      icon_url: '/icon1.png',
    },
    {
      uuid: 'condition-2',
      name: 'Condition Two',
      description: 'Second condition',
      version_uuid: 'N/A',
      icon_url: '/icon2.png',
    },
    {
      uuid: 'condition-3',
      name: 'Condition Three',
      description: 'Third condition',
      version_uuid: 'version-3',
      icon_url: '/icon3.png',
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    api.getContactListsAvailableConditionTypesUIA.mockResolvedValue(
      mockConditions
    );
    mocksOpts = createDefaultMocks({
      featureFlags: {
        enableHorizontalConditionBuilder: false,
        newCustomAutomationSegment: true,
      },
    });
  });

  const renderComponent = () => {
    return mount(ConditionsSelection, {
      propsData: {
        selectedCondition: null,
        editedRule: null,
      },
      ...mocksOpts,
    });
  };

  it('includes all conditions when enableHorizontalConditionBuilder is disabled', async () => {
    const wrapper = renderComponent();

    expect(api.getContactListsAvailableConditionTypesUIA).toHaveBeenCalled();

    await flushPromises();
    await nextTick();

    expect(wrapper.vm.isLoading).toBe(false);
    expect(wrapper.vm.conditions).toHaveLength(3);
    expect(wrapper.vm.conditions).toEqual(mockConditions);
    expect(
      wrapper.vm.conditions.find((c) => c.version_uuid === 'N/A')
    ).toBeDefined();

    wrapper.unmount();
  });

  describe('hidden steps', () => {
    const selectedCondition = {
      uuid: 'condition-uuid',
      name: 'Test UIA',
      version_uuid: 'version-live',
    };

    const uiaSteps = [
      {
        __id: 's1',
        type: 'count',
        step: 1,
        name: 'Count A',
        hidden: true,
        show: ['exactly'],
        default: { option: 'exactly', value: [3] },
        isValid: false,
      },
      {
        __id: 's2',
        type: 'radio',
        step: 2,
        name: 'Radio B',
        options: [{ option_id: 10, display_name: 'Is' }],
        default: { option_id: 10 },
        isValid: true,
      },
      {
        __id: 's3',
        type: 'count',
        step: 3,
        name: 'Count C',
        show: ['exactly'],
        default: { option: 'exactly', value: [1] },
        isValid: true,
      },
    ];

    const apiResponse = {
      condition_template: { external_condition_template_id: 'ext-tpl' },
      condition_template_version: {
        vendor: 'uia',
        template_uuid: 'tpl-u',
        external_condition_version_id: 'ver-ext',
        steps: uiaSteps,
      },
    };

    let wrapper;

    async function loadUiaEditor() {
      api.getConditionTypeUIA.mockResolvedValue(apiResponse);
      const base = createDefaultMocks({
        featureFlags: {
          enableHorizontalConditionBuilder: false,
          newCustomAutomationSegment: true,
        },
      });
      const w = shallowMount(ConditionsSelection, {
        props: { selectedCondition: null, editedRule: null },
        global: base.global,
      });
      await w.setProps({ selectedCondition });
      await flushPromises();
      await nextTick();
      return w;
    }

    afterEach(() => {
      wrapper?.unmount();
      wrapper = undefined;
    });

    it('omits hidden steps from visibleConditionSteps but retains full steps for commit', async () => {
      wrapper = await loadUiaEditor();

      expect(wrapper.vm.condition.steps).toHaveLength(3);
      expect(wrapper.vm.visibleConditionSteps).toHaveLength(2);
      expect(wrapper.vm.visibleConditionSteps.map((s) => s.__id)).toEqual([
        's2',
        's3',
      ]);

      const emitSpy = jest.spyOn(EventBus, '$emit');
      wrapper.vm.commitCondition();
      const payload = emitSpy.mock.calls.find(
        (c) => c[0] === 'conditions_selection.commit'
      )[1];
      expect(payload.condition.steps).toHaveLength(3);
      expect(payload.condition.steps.find((s) => s.__id === 's1').hidden).toBe(
        true
      );
      emitSpy.mockRestore();
    });

    it('validateSteps only requires visible steps to be valid', async () => {
      wrapper = await loadUiaEditor();

      wrapper.vm.validateSteps();
      expect(wrapper.vm.isSaveEnabled).toBe(true);

      wrapper.vm.condition.steps.find((s) => s.__id === 's2').isValid = false;
      wrapper.vm.validateSteps();
      expect(wrapper.vm.isSaveEnabled).toBe(false);
    });
  });

  describe('optional steps', () => {
    const selectedCondition = {
      uuid: 'condition-uuid',
      name: 'First Visit',
      version_uuid: 'version-live',
    };

    const uiaSteps = [
      {
        __id: 's1',
        type: 'timeframe',
        step: 1,
        external_id: 'tf1',
        name: 'When Did The Visit Occur?',
        optional: false,
        show: ['within_the_last'],
        default: { option: 'within_the_last', value: [5] },
        isValid: true,
      },
      {
        __id: 's2',
        type: 'radio',
        step: 2,
        external_id: 'opt1',
        name: 'Which Visits?',
        optional: true,
        options: [
          { option_id: 'all', display_name: 'All visits' },
          { option_id: 'specific', display_name: 'Specific visits' },
        ],
        default: { option_id: 'all' },
        isValid: true,
      },
    ];

    function buildApiResponse() {
      return {
        condition_template: { external_condition_template_id: 'ext-tpl' },
        condition_template_version: {
          vendor: 'uia',
          template_uuid: 'tpl-u',
          external_condition_version_id: 'ver-ext',
          steps: uiaSteps.map((step) => ({ ...step })),
        },
      };
    }

    async function loadUiaEditorWithOptional() {
      const wrapper = mountUiaConditionEditor(buildApiResponse());
      return loadUiaEditor(wrapper, selectedCondition);
    }

    it('preserves optional flag from core API on condition steps', async () => {
      const wrapper = await loadUiaEditorWithOptional();

      expect(
        wrapper.vm.condition.steps.find((s) => s.__id === 's1').optional
      ).toBe(false);
      expect(
        wrapper.vm.condition.steps.find((s) => s.__id === 's2').optional
      ).toBe(true);

      wrapper.unmount();
    });

    it('initializes optional steps as not included by default', async () => {
      const wrapper = await loadUiaEditorWithOptional();

      expect(
        wrapper.vm.condition.steps.find((s) => s.__id === 's2').included
      ).toBe(false);

      wrapper.unmount();
    });

    it('includes optional steps in visibleConditionSteps', async () => {
      const wrapper = await loadUiaEditorWithOptional();

      expect(wrapper.vm.visibleConditionSteps).toHaveLength(2);
      expect(wrapper.vm.visibleConditionSteps.map((s) => s.__id)).toEqual([
        's1',
        's2',
      ]);

      wrapper.unmount();
    });

    it('shows Optional Filters heading above the first optional step', async () => {
      const wrapper = await loadUiaEditorWithOptional();

      const heading = wrapper.find('.optional-filters-heading');
      expect(heading.exists()).toBe(true);
      expect(heading.text()).toBe('Optional Filters');

      wrapper.unmount();
    });

    it('renders optional steps with checkbox and hidden content when not included', async () => {
      const wrapper = await loadUiaEditorWithOptional();

      const stepFields = wrapper.findAllComponents(UiaConditionStepField);
      expect(stepFields).toHaveLength(2);

      const optionalAccordion = wrapper.findComponent(UiaOptionalStepAccordion);
      expect(optionalAccordion.exists()).toBe(true);
      expect(optionalAccordion.props('stepName')).toBe('Which Visits?');
      expect(optionalAccordion.props('displayStepNumber')).toBe(2);
      expect(optionalAccordion.props('included')).toBe(false);

      expect(wrapper.find('.optional-step-accordion--inactive').exists()).toBe(
        true
      );
      expect(wrapper.findComponent({ name: 'RadioField' }).exists()).toBe(
        false
      );

      wrapper.unmount();
    });

    it('shows optional field content after enabling inclusion checkbox', async () => {
      const wrapper = await loadUiaEditorWithOptional();

      wrapper.vm.condition.steps.find((s) => s.__id === 's2').included = true;
      await nextTick();

      expect(wrapper.findComponent({ name: 'RadioField' }).exists()).toBe(true);
      expect(
        wrapper.findComponent({ name: 'RadioField' }).props('embedInAccordion')
      ).toBe(true);

      wrapper.unmount();
    });

    it('excludes unchecked optional steps from UIASmartRule payload', async () => {
      const wrapper = await loadUiaEditorWithOptional();
      wrapper.vm.condition.steps.find((s) => s.__id === 's2').included = false;

      const rule = UIASmartRule({ condition: wrapper.vm.condition });
      expect(rule.steps).toHaveLength(1);
      expect(rule.steps[0].type).toBe('timeframe');

      wrapper.vm.condition.steps.find((s) => s.__id === 's2').included = true;
      const ruleWithOptional = UIASmartRule({
        condition: wrapper.vm.condition,
      });
      expect(ruleWithOptional.steps).toHaveLength(2);

      wrapper.unmount();
    });

    it('renders required steps without accordion when optional is false', async () => {
      const wrapper = await loadUiaEditorWithOptional();

      expect(wrapper.findAllComponents(UiaOptionalStepAccordion)).toHaveLength(
        1
      );

      const timeframeField = wrapper.findComponent({ name: 'TimeFrameField' });
      expect(timeframeField.exists()).toBe(true);
      expect(timeframeField.props('embedInAccordion')).toBe(false);
      expect(timeframeField.props('displayStepNumber')).toBe(1);

      wrapper.unmount();
    });

    it('does not block save when an unchecked optional step is invalid', async () => {
      const wrapper = await loadUiaEditorWithOptional();

      const requiredStep = wrapper.vm.condition.steps.find(
        (s) => s.__id === 's1'
      );
      const optionalStep = wrapper.vm.condition.steps.find(
        (s) => s.__id === 's2'
      );
      requiredStep.isValid = true;
      optionalStep.included = false;
      optionalStep.isValid = false;
      wrapper.vm.validateSteps();
      expect(wrapper.vm.isSaveEnabled).toBe(true);

      wrapper.unmount();
    });

    it('enables save after unchecking an invalid included optional step', async () => {
      const wrapper = await loadUiaEditorWithOptional();

      const optionalStep = wrapper.vm.condition.steps.find(
        (s) => s.__id === 's2'
      );
      optionalStep.included = true;
      optionalStep.isValid = false;
      wrapper.vm.validateSteps();
      expect(wrapper.vm.isSaveEnabled).toBe(false);

      wrapper.vm.setOptionalStepIncluded(optionalStep, false);
      expect(optionalStep.isValid).toBe(true);
      expect(wrapper.vm.isSaveEnabled).toBe(true);

      wrapper.unmount();
    });

    it('blocks save when an included optional step is invalid', async () => {
      const wrapper = await loadUiaEditorWithOptional();

      const optionalStep = wrapper.vm.condition.steps.find(
        (s) => s.__id === 's2'
      );
      optionalStep.included = true;
      optionalStep.isValid = false;
      wrapper.vm.validateSteps();
      expect(wrapper.vm.isSaveEnabled).toBe(false);

      wrapper.unmount();
    });

    it('blocks save when a required step is invalid even if optional step is unchecked and invalid', async () => {
      const wrapper = await loadUiaEditorWithOptional();

      wrapper.vm.condition.steps.find((s) => s.__id === 's1').isValid = false;
      wrapper.vm.condition.steps.find((s) => s.__id === 's2').isValid = false;
      wrapper.vm.validateSteps();
      expect(wrapper.vm.isSaveEnabled).toBe(false);

      wrapper.unmount();
    });

    it('uses sequential display step numbers across required and optional steps', async () => {
      const wrapper = await loadUiaEditorWithOptional();

      const stepFields = wrapper.findAllComponents(UiaConditionStepField);
      expect(stepFields[0].props('displayStepNumber')).toBe(1);
      expect(stepFields[1].props('displayStepNumber')).toBe(2);

      wrapper.unmount();
    });

    it('keeps omitted optional steps unchecked when reopening a saved condition', async () => {
      const editedRule = {
        condition: {
          template_uuid: 'tpl-u',
          template_version_uuid: 'version-live',
          steps: [
            {
              __id: 's1',
              type: 'timeframe',
              step: 1,
              external_id: 'tf1',
              optional: false,
              default: { option: 'within_the_last', value: [5] },
            },
            {
              __id: 's2',
              type: 'radio',
              step: 2,
              external_id: 'opt1',
              optional: true,
              included: false,
              default: { option_id: 'all' },
            },
          ],
        },
      };

      const wrapper = mountUiaConditionEditor(buildApiResponse(), {
        editedRule,
        selectedCondition: editedRule,
      });
      await flushPromises();
      await nextTick();

      expect(
        wrapper.vm.condition.steps.find((s) => s.__id === 's2').included
      ).toBe(false);

      wrapper.unmount();
    });

    it('marks saved optional steps as included when reopening a saved condition', async () => {
      const editedRule = {
        condition: {
          template_uuid: 'tpl-u',
          template_version_uuid: 'version-live',
          steps: [
            {
              __id: 's1',
              type: 'timeframe',
              step: 1,
              external_id: 'tf1',
              optional: false,
              default: { option: 'within_the_last', value: [5] },
            },
            {
              __id: 's2',
              type: 'radio',
              step: 2,
              external_id: 'opt1',
              optional: true,
              included: true,
              default: { option_id: 'all' },
            },
          ],
        },
      };

      const wrapper = mountUiaConditionEditor(buildApiResponse(), {
        editedRule,
        selectedCondition: editedRule,
      });
      await flushPromises();
      await nextTick();

      expect(
        wrapper.vm.condition.steps.find((s) => s.__id === 's2').included
      ).toBe(true);

      wrapper.unmount();
    });
  });

  describe('conditionTestRunner', () => {
    const selectedCondition = {
      uuid: 'condition-uuid',
      name: 'First Visit',
      version_uuid: 'version-live',
    };

    const uiaSteps = [
      {
        __id: 's1',
        type: 'timeframe',
        step: 1,
        external_id: 'tf1',
        name: 'When Did The Visit Occur?',
        optional: false,
        show: ['within_the_last'],
        default: { option: 'within_the_last', value: [5] },
        isValid: true,
      },
    ];

    const apiResponse = {
      condition_template: { external_condition_template_id: 'ext-tpl' },
      condition_template_version: {
        vendor: 'uia',
        template_uuid: 'tpl-u',
        external_condition_version_id: 'ver-ext',
        steps: uiaSteps,
      },
    };

    beforeEach(() => {
      resetIntegrationsAuthAxiosMocks();
      setupIntegrationsAuthAxiosPut({
        'bridge/test-condition': {
          success: {
            contact_list: ['alice@test.com', 'bob@test.com'],
            contact_count: 2,
          },
          payload: {
            uuid: 'UIA',
            frontend: true,
            vendor_condition_template_uuid: 'tpl-u',
            vendor_condition_template_version_uuid: 'version-live',
            steps: [
              {
                type: 'timeframe',
                step: 1,
                external_id: 'tf1',
                option: 'within_the_last',
                value: [5],
              },
            ],
          },
        },
      });
    });

    it('runs condition test via authAxios when Test Condition is clicked', async () => {
      api.getConditionTypeUIA.mockResolvedValue(apiResponse);
      const base = createDefaultMocks({
        getters: { isDevAccount: true },
        featureFlags: {
          enableHorizontalConditionBuilder: false,
          newCustomAutomationSegment: false,
        },
      });
      const wrapper = mount(ConditionsSelection, {
        props: { selectedCondition: null, editedRule: null },
        global: base.global,
      });
      await wrapper.setProps({ selectedCondition });
      await flushPromises();
      await nextTick();

      const testRunner = wrapper.find('.test-runner-cont');
      expect(testRunner.exists()).toBe(true);
      await testRunner.findComponent(ApolloButton).trigger('click');
      await flushPromises();

      const expectedPayload = UIASmartRule({ condition: wrapper.vm.condition });
      expect(authAxios.put).toHaveBeenCalledWith(
        'bridge/test-condition',
        expectedPayload
      );
      expect(wrapper.vm.testContactListPreview).toBe(
        'alice@test.com\nbob@test.com'
      );
      expect(wrapper.vm.testContactListCount).toBe('2');
      expect(wrapper.vm.testPayloadPreview).toEqual(
        expect.objectContaining({
          uuid: 'UIA',
          vendor_condition_template_uuid: 'tpl-u',
        })
      );

      wrapper.unmount();
    });
  });
});
