import { shallowMount } from '@vue/test-utils';
import MultiSelectField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/MultiSelectField.vue';
import * as api from '@/api';
import {
  OPERATOR_KEYS,
  DEFAULT_AVAILABLE_OPERATORS,
} from '@/values/multiselect-operators';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
jest.mock('@/api');

describe('MultiSelectField.vue', () => {
  let wrapper;
  let mocksOpts;

  const mockOptions = [
    { id: 1, name: 'Option 1', value: 'option1' },
    { id: 2, name: 'Option 2', value: 'option2' },
  ];

  const createWrapper = (fieldProps = {}) => {
    return shallowMount(MultiSelectField, {
      propsData: {
        fieldProp: {
          step: 1,
          name: 'Test Field',
          default: { option: OPERATOR_KEYS.ANY, value: [] },
          isValid: true,
          ...fieldProps,
        },
        templateUuid: 'test-template-uuid',
      },
      data() {
        return {
          isLoading: false,
          options: mockOptions,
          form: {
            selectedOptions: [],
            selectedOption: OPERATOR_KEYS.ANY,
            errorSelect: '',
          },
        };
      },
      ...mocksOpts,
    });
  };

  beforeEach(() => {
    api.getMultiselectItems.mockResolvedValue(mockOptions);
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
    }
    jest.clearAllMocks();
  });

  describe('availableOptions computed property', () => {
    it('returns all options when show array is not present (backward compatibility)', () => {
      wrapper = createWrapper();
      expect(wrapper.vm.availableOptions).toEqual(DEFAULT_AVAILABLE_OPERATORS);
    });

    it('respects the show array when present', () => {
      wrapper = createWrapper({
        show: [OPERATOR_KEYS.INCLUDE, OPERATOR_KEYS.EXCLUDE],
      });
      expect(wrapper.vm.availableOptions).toEqual([
        OPERATOR_KEYS.INCLUDE,
        OPERATOR_KEYS.EXCLUDE,
      ]);
    });

    it('returns only "any" when show array contains only "any"', () => {
      wrapper = createWrapper({ show: [OPERATOR_KEYS.ANY] });
      expect(wrapper.vm.availableOptions).toEqual([OPERATOR_KEYS.ANY]);
    });

    it('returns only "include" when show array contains only "include"', () => {
      wrapper = createWrapper({ show: [OPERATOR_KEYS.INCLUDE] });
      expect(wrapper.vm.availableOptions).toEqual([OPERATOR_KEYS.INCLUDE]);
    });

    it('returns only "exclude" when show array contains only "exclude"', () => {
      wrapper = createWrapper({ show: [OPERATOR_KEYS.EXCLUDE] });
      expect(wrapper.vm.availableOptions).toEqual([OPERATOR_KEYS.EXCLUDE]);
    });

    it('returns only "include_only" when show array contains only "include_only"', () => {
      wrapper = createWrapper({ show: [OPERATOR_KEYS.INCLUDE_ONLY] });
      expect(wrapper.vm.availableOptions).toEqual([OPERATOR_KEYS.INCLUDE_ONLY]);
    });

    it('returns only "exclude_except" when show array contains only "exclude_except"', () => {
      wrapper = createWrapper({ show: [OPERATOR_KEYS.EXCLUDE_EXCEPT] });
      expect(wrapper.vm.availableOptions).toEqual([
        OPERATOR_KEYS.EXCLUDE_EXCEPT,
      ]);
    });

    it('returns all new operators when show array contains them', () => {
      wrapper = createWrapper({
        show: [
          OPERATOR_KEYS.INCLUDE,
          OPERATOR_KEYS.EXCLUDE_EXCEPT,
          OPERATOR_KEYS.EXCLUDE,
          OPERATOR_KEYS.INCLUDE_ONLY,
        ],
      });
      expect(wrapper.vm.availableOptions).toEqual([
        OPERATOR_KEYS.INCLUDE,
        OPERATOR_KEYS.EXCLUDE_EXCEPT,
        OPERATOR_KEYS.EXCLUDE,
        OPERATOR_KEYS.INCLUDE_ONLY,
      ]);
    });

    it('returns all options when show array is empty (fallback to default behavior)', () => {
      wrapper = createWrapper({ show: [] });
      expect(wrapper.vm.availableOptions).toEqual(DEFAULT_AVAILABLE_OPERATORS);
    });
  });

  describe('didChange method', () => {
    beforeEach(() => {
      wrapper = createWrapper();
    });

    it('clears selectedOptions and updates field.default when selectedOption is "any"', async () => {
      wrapper.vm.form = {
        selectedOptions: [{ id: 1, name: 'Option 1', value: 'option1' }],
        selectedOption: OPERATOR_KEYS.ANY,
        errorSelect: '',
      };
      await nextTick();

      await wrapper.vm.didChange();

      expect(wrapper.vm.form.selectedOptions).toEqual([]);
      expect(wrapper.vm.field.default).toEqual({
        option: OPERATOR_KEYS.ANY,
        value: [],
      });
      expect(wrapper.vm.field.isValid).toBe(true);
      expect(wrapper.vm.$log).toHaveBeenCalledWith(
        'multiSelectField isvalid=',
        true
      );
    });

    it('updates field.default correctly when selectedOption is "include"', async () => {
      wrapper.vm.form = {
        selectedOptions: [{ id: 1, name: 'Option 1', value: 'option1' }],
        selectedOption: OPERATOR_KEYS.INCLUDE,
        errorSelect: '',
      };
      await nextTick();

      await wrapper.vm.didChange();

      expect(wrapper.vm.field.default).toEqual({
        option: OPERATOR_KEYS.INCLUDE,
        value: [{ id: 1, name: 'Option 1', value: 'option1' }],
      });
      expect(wrapper.vm.field.isValid).toBe(true);
      expect(wrapper.vm.$log).toHaveBeenCalledWith(
        'multiSelectField isvalid=',
        true
      );
    });

    it('updates field.default correctly when selectedOption is "exclude"', async () => {
      wrapper.vm.form = {
        selectedOptions: [{ id: 2, name: 'Option 2', value: 'option2' }],
        selectedOption: OPERATOR_KEYS.EXCLUDE,
        errorSelect: '',
      };
      await nextTick();

      await wrapper.vm.didChange();

      expect(wrapper.vm.field.default).toEqual({
        option: OPERATOR_KEYS.EXCLUDE,
        value: [{ id: 2, name: 'Option 2', value: 'option2' }],
      });
      expect(wrapper.vm.field.isValid).toBe(true);
    });

    it('updates field.default correctly when selectedOption is "include_only"', async () => {
      wrapper.vm.form = {
        selectedOptions: [{ id: 1, name: 'Option 1', value: 'option1' }],
        selectedOption: OPERATOR_KEYS.INCLUDE_ONLY,
        errorSelect: '',
      };
      await nextTick();

      await wrapper.vm.didChange();

      expect(wrapper.vm.field.default).toEqual({
        option: OPERATOR_KEYS.INCLUDE_ONLY,
        value: [{ id: 1, name: 'Option 1', value: 'option1' }],
      });
      expect(wrapper.vm.field.isValid).toBe(true);
      expect(wrapper.vm.$log).toHaveBeenCalledWith(
        'multiSelectField isvalid=',
        true
      );
    });

    it('updates field.default correctly when selectedOption is "exclude_except"', async () => {
      wrapper.vm.form = {
        selectedOptions: [{ id: 2, name: 'Option 2', value: 'option2' }],
        selectedOption: OPERATOR_KEYS.EXCLUDE_EXCEPT,
        errorSelect: '',
      };
      await nextTick();

      await wrapper.vm.didChange();

      expect(wrapper.vm.field.default).toEqual({
        option: OPERATOR_KEYS.EXCLUDE_EXCEPT,
        value: [{ id: 2, name: 'Option 2', value: 'option2' }],
      });
      expect(wrapper.vm.field.isValid).toBe(true);
      expect(wrapper.vm.$log).toHaveBeenCalledWith(
        'multiSelectField isvalid=',
        true
      );
    });

    it('validates correctly when selectedOption is not "any" and selectedOptions is empty', async () => {
      wrapper.vm.form = {
        selectedOptions: [],
        selectedOption: OPERATOR_KEYS.INCLUDE,
        errorSelect: '',
      };
      await nextTick();

      await wrapper.vm.didChange();

      expect(wrapper.vm.field.isValid).toBe(false);
      expect(wrapper.vm.form.errorSelect).toBe('error');
      expect(wrapper.vm.$log).toHaveBeenCalledWith(
        'multiSelectField isvalid=',
        false
      );
    });

    it('validates correctly when selectedOption is "include_only" and selectedOptions is empty', async () => {
      wrapper.vm.form = {
        selectedOptions: [],
        selectedOption: OPERATOR_KEYS.INCLUDE_ONLY,
        errorSelect: '',
      };
      await nextTick();

      await wrapper.vm.didChange();

      expect(wrapper.vm.field.isValid).toBe(false);
      expect(wrapper.vm.form.errorSelect).toBe('error');
    });

    it('validates correctly when selectedOption is "exclude_except" and selectedOptions is empty', async () => {
      wrapper.vm.form = {
        selectedOptions: [],
        selectedOption: OPERATOR_KEYS.EXCLUDE_EXCEPT,
        errorSelect: '',
      };
      await nextTick();

      await wrapper.vm.didChange();

      expect(wrapper.vm.field.isValid).toBe(false);
      expect(wrapper.vm.form.errorSelect).toBe('error');
    });

    it('emits didValidate event after validation', async () => {
      await wrapper.vm.didChange();

      expect(wrapper.emitted().didValidate).toBeTruthy();
    });
  });

  // Helper to check if an operator is in the operatorChoices computed property
  const hasOperatorChoice = (wrapper, operatorKey) => {
    return wrapper.vm.operatorChoices.some(
      (choice) => choice.value === operatorKey
    );
  };

  describe('All Options Available (No show Present)', () => {
    it('renders all options when show is not present', async () => {
      wrapper = createWrapper({
        default: { option: OPERATOR_KEYS.ANY, value: [] },
      });

      await nextTick();

      expect(wrapper.vm.availableOptions).toEqual(DEFAULT_AVAILABLE_OPERATORS);
      // Check operatorChoices computed property instead of DOM elements (shallowMount stubs ApolloChoicelist)
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.ANY)).toBe(true);
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.INCLUDE)).toBe(true);
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.EXCLUDE)).toBe(true);
    });

    it('sets default to "any" when not specified and show is not present', async () => {
      wrapper = createWrapper({
        default: { option: OPERATOR_KEYS.ANY, value: [] },
      });

      await nextTick();
      expect(wrapper.vm.form.selectedOption).toBe(OPERATOR_KEYS.ANY);
    });
  });

  describe('Limited Options (show Present)', () => {
    it('renders only options listed in show array', async () => {
      wrapper = createWrapper({
        show: [OPERATOR_KEYS.INCLUDE, OPERATOR_KEYS.EXCLUDE],
        default: { option: OPERATOR_KEYS.EXCLUDE, value: [] },
      });

      await nextTick();

      expect(wrapper.vm.availableOptions).toEqual([
        OPERATOR_KEYS.INCLUDE,
        OPERATOR_KEYS.EXCLUDE,
      ]);
      // Check operatorChoices computed property instead of DOM elements (shallowMount stubs ApolloChoicelist)
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.ANY)).toBe(false);
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.INCLUDE)).toBe(true);
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.EXCLUDE)).toBe(true);
    });

    it('respects default.option when it is in the show array', async () => {
      wrapper = createWrapper({
        show: [OPERATOR_KEYS.INCLUDE, OPERATOR_KEYS.EXCLUDE],
        default: { option: OPERATOR_KEYS.EXCLUDE, value: [] },
      });

      await nextTick();
      expect(wrapper.vm.form.selectedOption).toBe(OPERATOR_KEYS.EXCLUDE);
    });
  });

  describe('Handle default.option with show array', () => {
    it('uses default.option when show is not provided', async () => {
      wrapper = createWrapper({
        default: { option: OPERATOR_KEYS.INCLUDE, value: [] },
      });

      await wrapper.vm.fetchRemoteData();
      expect(wrapper.vm.form.selectedOption).toBe(OPERATOR_KEYS.INCLUDE);
    });

    it('uses default.option when it exists in show array', async () => {
      wrapper = createWrapper({
        show: [OPERATOR_KEYS.INCLUDE, OPERATOR_KEYS.EXCLUDE],
        default: { option: OPERATOR_KEYS.EXCLUDE, value: [] },
      });

      await wrapper.vm.fetchRemoteData();
      expect(wrapper.vm.form.selectedOption).toBe(OPERATOR_KEYS.EXCLUDE);
    });

    it('falls back to "exclude" when default.option is not in show array and show contains "exclude"', async () => {
      wrapper = createWrapper({
        show: [OPERATOR_KEYS.INCLUDE, OPERATOR_KEYS.EXCLUDE],
        default: { option: OPERATOR_KEYS.ANY, value: [] },
      });

      await wrapper.vm.fetchRemoteData();
      expect(wrapper.vm.form.selectedOption).toBe(OPERATOR_KEYS.EXCLUDE);
    });

    it('falls back to "exclude" when default.option is not provided and show array contains "exclude"', async () => {
      wrapper = createWrapper({
        show: [OPERATOR_KEYS.EXCLUDE],
        default: { value: [] },
      });

      await wrapper.vm.fetchRemoteData();
      expect(wrapper.vm.form.selectedOption).toBe(OPERATOR_KEYS.EXCLUDE);
    });

    it('uses include_only when default.option is set to include_only', async () => {
      wrapper = createWrapper({
        show: [OPERATOR_KEYS.INCLUDE_ONLY, OPERATOR_KEYS.EXCLUDE_EXCEPT],
        default: { option: OPERATOR_KEYS.INCLUDE_ONLY, value: [] },
      });

      await wrapper.vm.fetchRemoteData();
      expect(wrapper.vm.form.selectedOption).toBe(OPERATOR_KEYS.INCLUDE_ONLY);
    });

    it('uses exclude_except when default.option is set to exclude_except', async () => {
      wrapper = createWrapper({
        show: [OPERATOR_KEYS.INCLUDE_ONLY, OPERATOR_KEYS.EXCLUDE_EXCEPT],
        default: { option: OPERATOR_KEYS.EXCLUDE_EXCEPT, value: [] },
      });

      await wrapper.vm.fetchRemoteData();
      expect(wrapper.vm.form.selectedOption).toBe(OPERATOR_KEYS.EXCLUDE_EXCEPT);
    });

    it('falls back to first available option when default is not in show array', async () => {
      wrapper = createWrapper({
        show: [OPERATOR_KEYS.INCLUDE_ONLY, OPERATOR_KEYS.EXCLUDE_EXCEPT],
        default: { option: OPERATOR_KEYS.ANY, value: [] },
      });

      await wrapper.vm.fetchRemoteData();
      expect(wrapper.vm.form.selectedOption).toBe(OPERATOR_KEYS.INCLUDE_ONLY);
    });
  });

  describe('Backward Compatibility', () => {
    it('maintains backward compatibility for existing audiences with include operator', async () => {
      wrapper = createWrapper({
        default: { option: OPERATOR_KEYS.INCLUDE, value: [mockOptions[0]] },
      });

      await wrapper.vm.fetchRemoteData();

      expect(wrapper.vm.form.selectedOption).toBe(OPERATOR_KEYS.INCLUDE);
      expect(wrapper.vm.form.selectedOptions).toEqual([mockOptions[0]]);
      expect(wrapper.vm.field.default).toEqual({
        option: OPERATOR_KEYS.INCLUDE,
        value: [mockOptions[0]],
      });
    });

    it('maintains backward compatibility for existing audiences with exclude operator', async () => {
      wrapper = createWrapper({
        default: { option: OPERATOR_KEYS.EXCLUDE, value: [mockOptions[1]] },
      });

      await wrapper.vm.fetchRemoteData();

      expect(wrapper.vm.form.selectedOption).toBe(OPERATOR_KEYS.EXCLUDE);
      expect(wrapper.vm.form.selectedOptions).toEqual([mockOptions[1]]);
      expect(wrapper.vm.field.default).toEqual({
        option: OPERATOR_KEYS.EXCLUDE,
        value: [mockOptions[1]],
      });
    });

    it('handles legacy array format for default value', async () => {
      wrapper = createWrapper({
        default: [mockOptions[0]],
      });

      await wrapper.vm.fetchRemoteData();

      expect(wrapper.vm.form.selectedOption).toBe(OPERATOR_KEYS.ANY);
      expect(wrapper.vm.field.default.option).toBe(OPERATOR_KEYS.ANY);
    });
  });

  describe('Operator Mapping to Backend', () => {
    it('correctly maps "include" to backend operator IN', async () => {
      wrapper = createWrapper({
        default: { option: OPERATOR_KEYS.INCLUDE, value: [mockOptions[0]] },
      });

      await wrapper.vm.fetchRemoteData();

      // The component stores the operator as-is, backend receives 'include' which maps to IN
      expect(wrapper.vm.field.default.option).toBe(OPERATOR_KEYS.INCLUDE);
    });

    it('correctly maps "exclude" to backend operator NOT_IN', async () => {
      wrapper = createWrapper({
        default: { option: OPERATOR_KEYS.EXCLUDE, value: [mockOptions[0]] },
      });

      await wrapper.vm.fetchRemoteData();

      // The component stores the operator as-is, backend receives 'exclude' which maps to NOT_IN
      expect(wrapper.vm.field.default.option).toBe(OPERATOR_KEYS.EXCLUDE);
    });

    it('correctly maps "include_only" to backend operator IN_ONLY', async () => {
      wrapper = createWrapper({
        show: [OPERATOR_KEYS.INCLUDE_ONLY, OPERATOR_KEYS.EXCLUDE_EXCEPT],
        default: {
          option: OPERATOR_KEYS.INCLUDE_ONLY,
          value: [mockOptions[0]],
        },
      });

      await wrapper.vm.fetchRemoteData();

      // The component stores the operator as-is, backend receives 'include_only' which maps to IN_ONLY
      expect(wrapper.vm.field.default.option).toBe(OPERATOR_KEYS.INCLUDE_ONLY);
    });

    it('correctly maps "exclude_except" to backend operator NOT_IN_EXCEPT', async () => {
      wrapper = createWrapper({
        show: [OPERATOR_KEYS.INCLUDE_ONLY, OPERATOR_KEYS.EXCLUDE_EXCEPT],
        default: {
          option: OPERATOR_KEYS.EXCLUDE_EXCEPT,
          value: [mockOptions[0]],
        },
      });

      await wrapper.vm.fetchRemoteData();

      // The component stores the operator as-is, backend receives 'exclude_except' which maps to NOT_IN_EXCEPT
      expect(wrapper.vm.field.default.option).toBe(
        OPERATOR_KEYS.EXCLUDE_EXCEPT
      );
    });
  });

  describe('Radio Button Visibility', () => {
    it('hides operators not included in show array', async () => {
      wrapper = createWrapper({
        show: [OPERATOR_KEYS.INCLUDE, OPERATOR_KEYS.EXCLUDE],
        default: { option: OPERATOR_KEYS.INCLUDE, value: [] },
      });

      await nextTick();

      // Check operatorChoices computed property instead of DOM elements (shallowMount stubs ApolloChoicelist)
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.INCLUDE)).toBe(true);
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.EXCLUDE)).toBe(true);
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.ANY)).toBe(false);
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.INCLUDE_ONLY)).toBe(
        false
      );
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.EXCLUDE_EXCEPT)).toBe(
        false
      );
    });

    it('shows all operators when show array includes all', async () => {
      wrapper = createWrapper({
        show: [
          OPERATOR_KEYS.INCLUDE,
          OPERATOR_KEYS.EXCLUDE,
          OPERATOR_KEYS.INCLUDE_ONLY,
          OPERATOR_KEYS.EXCLUDE_EXCEPT,
        ],
        default: { option: OPERATOR_KEYS.INCLUDE, value: [] },
      });

      await nextTick();

      // Check operatorChoices computed property instead of DOM elements (shallowMount stubs ApolloChoicelist)
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.INCLUDE)).toBe(true);
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.EXCLUDE)).toBe(true);
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.INCLUDE_ONLY)).toBe(true);
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.EXCLUDE_EXCEPT)).toBe(
        true
      );
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.ANY)).toBe(false);
    });

    it('shows only new operators when show array contains only them', async () => {
      wrapper = createWrapper({
        show: [OPERATOR_KEYS.INCLUDE_ONLY, OPERATOR_KEYS.EXCLUDE_EXCEPT],
        default: { option: OPERATOR_KEYS.INCLUDE_ONLY, value: [] },
      });

      await nextTick();

      // Check operatorChoices computed property instead of DOM elements (shallowMount stubs ApolloChoicelist)
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.INCLUDE_ONLY)).toBe(true);
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.EXCLUDE_EXCEPT)).toBe(
        true
      );
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.INCLUDE)).toBe(false);
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.EXCLUDE)).toBe(false);
      expect(hasOperatorChoice(wrapper, OPERATOR_KEYS.ANY)).toBe(false);
    });
  });

  describe('displayStepNumber (visible-only badge)', () => {
    it('shows displayStepNumber in the step badge instead of template step when set', async () => {
      wrapper = shallowMount(MultiSelectField, {
        propsData: {
          fieldProp: {
            step: 9,
            name: 'Locations',
            default: { option: OPERATOR_KEYS.ANY, value: [] },
            isValid: true,
          },
          templateUuid: 'test-template-uuid',
          displayStepNumber: 2,
        },
        data() {
          return {
            isLoading: false,
            options: mockOptions,
            form: {
              selectedOptions: [],
              selectedOption: OPERATOR_KEYS.ANY,
              errorSelect: '',
            },
          };
        },
        ...mocksOpts,
      });
      await nextTick();
      expect(wrapper.find('.field-step').text()).toBe('2');
    });
  });
});
