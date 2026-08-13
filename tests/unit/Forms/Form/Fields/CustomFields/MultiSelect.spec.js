import { mount } from '@vue/test-utils';
import MultiSelect from '@/components/Forms/Form/Fields/CustomFields/Multiselect';
import EventBus from '@/event-bus';

jest.mock('@/event-bus');
describe('MultiSelect.vue', () => {
  const multiselectProps = {
    field: null,
    required: false,
    label: '',
    options: '',
  };

  it('Renders properly in default state', async () => {
    const wrapper = mount(MultiSelect, {
      propsData: multiselectProps,
    });
    expect(wrapper.find('[data-test-main-header]').text()).toBe(
      'Build your multi-selection based question'
    );
    expect(wrapper.find('[data-test-options-label]').text()).toBe(
      'What options are available?'
    );
    expect(wrapper.find('[data-test-cancel-button]').text()).toBe('Cancel');

    expect(wrapper.find('[data-test-input-label]').text()).toBe(
      'What is the question you want to ask?'
    );
    expect(wrapper.find('[data-test-question-input]').exists()).toBe(true);
    expect(wrapper.find('[data-test-option-input]').exists()).toBe(true);
    expect(wrapper.find('[data-test-required-switch]').exists()).toBe(true);

    expect(wrapper.find('[data-test-remove-option-button]').text()).toBe(
      'Remove'
    );
    expect(wrapper.findAll('[data-test-add-option-button]').at(0).text()).toBe(
      'Add another option'
    );
  });

  it('Renders properly in default state with some inputs changed', async () => {
    const wrapper = mount(MultiSelect, {
      propsData: multiselectProps,
    });
    expect(wrapper.find('span').text()).toBe(
      'Build your multi-selection based question'
    );
    expect(wrapper.find('[data-test-cancel-button]').exists()).toBe(true);
    // add question input text
    expect(wrapper.findAll('label').at(0).text()).toBe(
      'What is the question you want to ask?'
    );
    const textInputQuestion = wrapper
      .findAll('[data-test-question-input]')
      .at(0);
    expect(textInputQuestion.exists()).toBe(true);
    // add first option input
    const option1Input = wrapper.find('[data-test-option-input ]');
    expect(option1Input.exists()).toBe(true);
    expect(wrapper.find('[data-test-option-input]'));
    expect(wrapper.vm.options).toEqual([{ label: 'Option 1' }]);
    const addOption2 = wrapper.findAll('xpl-button').at(1);
    // add second option
    await addOption2.trigger('click');
    expect(wrapper.findAll('[data-test-option-input ]')).toHaveLength(2);
    // add second option input
    const option2Input = wrapper.findAll('[data-test-option-input ]').at(1);
    expect(option2Input.exists()).toBe(true);
    expect(wrapper.vm.options).toEqual([
      { label: 'Option 1' },
      { label: 'Option 2' },
    ]);
    // remove second option input
    const inputRemoveOption2 = wrapper
      .findAll('[data-test-remove-option-button]')
      .at(1);
    await inputRemoveOption2.trigger('click');
    expect(wrapper.findAll('[data-test-option-input ]')).toHaveLength(1);

    // Save component and validate event emitted with expected payload
    const saveButton = wrapper.find('[data-test-save-button]');
    await saveButton.trigger('click');

    EventBus.$emit.mockReset();
    // Cancel component and validate expected event is emitted
    const cancelButton = wrapper.find('[data-test-cancel-button]');
    await cancelButton.trigger('click');
    expect(EventBus.$emit.mock.calls[0][0]).toBe('field.cancel');
  });

  it('Renders disabled question input', async () => {
    const newProps = Object.assign({}, multiselectProps);
    newProps.field = {
      order: 19,
      id: 'custom_sim',
      type: 'dropdown',
      label: '',
      required: false,
      include: true,
      options: [{ label: 'Option 1' }],
      index: 18,
      fieldIndex: 18,
    };
    const wrapper = mount(MultiSelect, {
      propsData: newProps,
    });

    const saveButton = wrapper.find('[data-test-save-button]');
    expect(saveButton.attributes().disabled).toBe('true');
  });
});
