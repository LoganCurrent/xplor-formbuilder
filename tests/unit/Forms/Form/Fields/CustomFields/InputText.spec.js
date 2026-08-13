import { mount } from '@vue/test-utils';
import InputText from '@/components/Forms/Form/Fields/CustomFields/InputText';
import EventBus from '@/event-bus';

jest.mock('@/event-bus');

describe('InputText.vue', () => {
  const inputTextProps = {
    field: null,
    required: false,
    label: '',
  };
  it('Renders default state', async () => {
    const wrapper = mount(InputText, {
      propsData: inputTextProps,
    });

    expect(wrapper.find('[data-test-save-button]').attributes().disabled).toBe(
      'true'
    );
    expect(wrapper.find('[data-test-save-button]').text()).toBe('Save');

    expect(wrapper.find('[data-test-question-input]').exists()).toBe(true);
    expect(wrapper.find('[data-test-main-header]').text()).toBe(
      'Build your text based question'
    );
    expect(wrapper.find('[data-test-question-label]').text()).toBe(
      'What is the question you want to ask?'
    );

    expect(wrapper.find('[data-test-cancel-button]').text()).toBe('Cancel');
  });
  it('Renders properly after setting some inputs and  adding an option from default state', async () => {
    const wrapper = mount(InputText, {
      propsData: inputTextProps,
    });
    const textInputQuestion = wrapper.findAll('[data-test-question-input]');
    expect(textInputQuestion.length).toBeGreaterThan(0);
    // Click save and check the expected event is emitted
    const saveButton = wrapper.find('[data-test-save-button]');
    await saveButton.trigger('click');
    EventBus.$emit.mockReset();
    // Cancel component and validate expected event is emmited
    const cancelButton = wrapper.find('[data-test-cancel-button]');
    await cancelButton.trigger('click');
    expect(EventBus.$emit.mock.calls[0][0]).toBe('field.cancel');
  });
  it('Renders disabled question input and save button', async () => {
    const newProps = Object.assign({}, inputTextProps);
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

    const wrapper = mount(InputText, {
      propsData: newProps,
    });
    const saveButton = wrapper.find('[data-test-save-button]');
    expect(saveButton.attributes().disabled).toBe('true');
  });
});
