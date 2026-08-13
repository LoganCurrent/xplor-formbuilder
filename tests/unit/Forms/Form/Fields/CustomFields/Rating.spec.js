import { mount } from '@vue/test-utils';
import Rating from '@/components/Forms/Form/Fields/CustomFields/Rating';
import EventBus from '@/event-bus';

jest.mock('@/event-bus');

describe('Rating.vue', () => {
  const ratingProps = {
    field: null,
    required: false,
    low: 'Bad',
    high: 'Good',
    label: '',
  };
  it('Renders properly from default state', async () => {
    const wrapper = mount(Rating, {
      propsData: ratingProps,
    });

    expect(wrapper.find('[data-test-main-header]').text()).toBe(
      'Build your rating question'
    );
    expect(wrapper.find('[data-test-cancel-button]').text()).toBe('Cancel');
    expect(wrapper.find('[data-test-input-label]').text()).toBe(
      'What is the question you want to ask?'
    );
    expect(wrapper.find('[data-test-low-input]').exists()).toBe(true);
    expect(wrapper.find('[data-test-high-input]').exists()).toBe(true);
    expect(wrapper.find('[data-test-low-label]').text()).toBe('Low Rating');
    expect(wrapper.find('[data-test-high-label]').text()).toBe('High Rating');
    expect(wrapper.find('[data-test-save-button]').text()).toBe('Save');
  });

  it('Renders properly with some input changes', async () => {
    const wrapper = mount(Rating, {
      propsData: ratingProps,
    });
    // set question text
    const textInputQuestion = wrapper.find('[data-test-question-input]');
    expect(textInputQuestion.exists()).toBe(true);
    // set high value
    const high = wrapper.find('[data-test-high-input]');
    expect(high.exists()).toBe(true);
    // set low value
    const low = wrapper.find('[data-test-low-input]');
    expect(low.exists()).toBe(true);
    // Set required field

    // Save component and validate event emitt
    const saveButton = wrapper.find('[data-test-save-button]');
    await saveButton.trigger('click');

    EventBus.$emit.mockReset();
    // Cancel component and validate expected event is emmited
    const cancelButton = wrapper.find('[data-test-cancel-button]');
    await cancelButton.trigger('click');
    expect(EventBus.$emit.mock.calls[0][0]).toBe('field.cancel');
  });
  it('Renders disabled question input', async () => {
    const newProps = Object.assign({}, ratingProps);
    newProps.field = {
      order: 19,
      id: 'custom_ham',
      type: 'rating',
      label: '',
      required: false,
      include: true,
      low: 'Bad',
      high: 'Good',
      index: 18,
      fieldIndex: 18,
    };
    const wrapper = mount(Rating, {
      propsData: newProps,
    });

    const saveButton = wrapper.find('[data-test-save-button]');
    expect(saveButton.attributes().disabled).toBe('true');
  });
});
