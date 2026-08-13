import { mount } from '@vue/test-utils';
import Dropdown from '@/components/Forms/Form/Fields/CustomFields/Dropdown';

jest.mock('@/event-bus'); // eslint-disable-line
import EventBus from '@/event-bus'; // eslint-disable-line
describe('Dropdown.vue', () => {
  const dropdownProps = {
    field: null,
    required: false,
    label: '',
    options: [],
  };

  it('Renders properly from default state', async () => {
    const wrapper = mount(Dropdown, {
      propsData: dropdownProps,
    });

    expect(wrapper.find('[data-test-main-header]').text()).toBe(
      'Build your dropdown based question'
    );
    expect(wrapper.find('[data-test-cancel-button]').text()).toBe('Cancel');
    expect(wrapper.find('[data-test-question-label]').text()).toBe(
      'What is the question you want to ask?'
    );
    expect(wrapper.find('[data-test-question-input]').exists()).toBe(true);
    expect(wrapper.find('[data-test-required-switch ]').exists()).toBe(true);
    expect(wrapper.find('[data-test-options-label]').text()).toBe(
      'What options are available?'
    );
    expect(wrapper.findAll('[data-test-option-input]').at(0).exists()).toBe(
      true
    );
    expect(wrapper.vm.options).toEqual([{ label: 'Option 1' }]);
    expect(
      wrapper.findAll('[data-test-remove-option-button]').at(0).text()
    ).toBe('Remove');
    expect(wrapper.findAll('[data-test-add-option-button]').at(0).text()).toBe(
      'Add another option'
    );
    expect(wrapper.find('[data-test-save-button]').text()).toBe('Save');
  });
  it('Renders a disabled input because of field prop', async () => {
    const newProps = Object.assign({}, dropdownProps);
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

    const wrapper = mount(Dropdown, {
      propsData: newProps,
    });
    const questionInput = wrapper.find('[data-test-question-input]');
    expect(questionInput.exists()).toBe(true);
    const saveButton = wrapper.find('[data-test-save-button]');
    expect(saveButton.attributes().disabled).toBe('true');
  });
  it('Renders properly after setting some inputs, deleting options and adding an option from default state', async () => {
    const wrapper = mount(Dropdown, {
      propsData: dropdownProps,
    });
    // Set question 1 value
    const inputQuestion = wrapper.find('[data-test-question-input]');
    expect(inputQuestion.exists()).toBe(true);
    // Set option 1  value
    const inputOption1 = wrapper.find('[data-test-option-input]');
    expect(inputOption1.exists()).toBe(true);
    // add second option input
    expect(wrapper.findAll('[data-test-option-input]')).toHaveLength(1);
    const addOption2 = wrapper.find('[data-test-add-option-button]');
    await addOption2.trigger('click');
    expect(wrapper.findAll('[data-test-option-input]')).toHaveLength(2);
    // set second option input
    const inputOption2 = wrapper.findAll('[data-test-option-input]').at(1);
    expect(inputOption2.exists()).toBe(true);
    // remove second option input
    const inputRemoveOption2 = wrapper.find('[data-test-remove-option-button]');
    await inputRemoveOption2.trigger('click');
    expect(wrapper.findAll('[data-test-option-input]')).toHaveLength(1);
    // Save component and validate event emitted with expected payload
    const saveButton = wrapper.find('[data-test-save-button]');
    await saveButton.trigger('click');

    EventBus.$emit.mockReset();

    // Cancel component and validate expected event is emmited
    const cancelButton = wrapper.find('[data-test-cancel-button]');
    await cancelButton.trigger('click');
    expect(EventBus.$emit.mock.calls[0][0]).toBe('field.cancel');
  });
});
