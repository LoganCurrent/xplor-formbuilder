import { mount } from '@vue/test-utils';
import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import CustomField from '@/components/Forms/Form/Fields/CustomField.vue';

jest.mock('@/event-bus');
import EventBus from '@/event-bus';
import { createDefaultMocks, getWrapperProps } from 'tests/test-helpers';
import { nextTick } from 'vue';
describe('CustomField.vue', () => {
  const customFieldProps = {
    fieldIndex: 1,
    high: null,
    low: null,
    options: [],
    placeholder: '',
    required: false,
    type: '',
    model: null,
    texts: [null, '', '', '', null],
  };

  const renderWrapper = (propsData) => {
    return mount(CustomField, {
      propsData,
      ...createDefaultMocks(),
    });
  };

  it('Renders properly from default state type dropdown', async () => {
    const wrapper = renderWrapper({
      ...customFieldProps,
      placeholder: 'chill',
      options: [{ label: 'Watermelon' }],
      type: 'dropdown',
    });

    expect(wrapper.find('[data-test-placeholder-label]').text()).toBe('chill');
    expect(wrapper.find('[data-test-dropdown-select]').exists()).toBe(true);

    const apolloSelect = wrapper.findComponent({ name: 'ApolloSelect' });
    expect(apolloSelect.exists()).toBe(true);
    const choices = apolloSelect.props('choices') || [];
    expect(choices).toHaveLength(1);
    expect(choices[0].label).toBe('Watermelon');

    expect(wrapper.find('[data-test-edit-button]').text()).toBe('Edit');
    expect(wrapper.find('[data-test-remove-button]').text()).toBe('Remove');
  });

  it('Renders properly drop down , user interaction', async () => {
    const wrapper = renderWrapper({
      ...customFieldProps,
      placeholder: 'chill',
      options: [{ label: 'Watermelon' }, { label: 'bannnana' }],
      type: 'dropdown',
    });

    const apolloSelect = wrapper.findComponent({ name: 'ApolloSelect' });
    const choices = apolloSelect.props('choices') || [];
    expect(choices).toHaveLength(2);
    expect(choices[1].label).toBe('bannnana');
    apolloSelect.vm.$emit('update:modelValue', 'bannnana');
    apolloSelect.vm.$emit('input', 'bannnana');
    await nextTick();
    expect(wrapper.vm.model).toBe('bannnana');
    // Edit  field and validate event emitted with expected payload
    const editButton = wrapper.find('[data-test-edit-button]');
    await editButton.trigger('click');
    expect(EventBus.$emit.mock.calls[0][0]).toBe('field.edit');
    expect(EventBus.$emit.mock.calls[0]).toEqual(['field.edit', 1]);
    EventBus.$emit.mockReset();
  });

  it('Renders properly from default state type multiselect', async () => {
    const wrapper = renderWrapper({
      ...customFieldProps,
      placeholder: 'vehicles',
      options: [
        { label: 'yes fire trucks', model: false },
        { label: 'sausage mobile', model: false },
      ],
      type: 'multi',
    });

    expect(wrapper.find('[data-test-placeholder-label]').text()).toBe(
      'vehicles'
    );
    expect(wrapper.findAll('[data-test-multiselect-option]')).toHaveLength(2);
    expect(wrapper.findAll('xpl-button').at(0).text()).toBe('Edit');
    expect(wrapper.findAll('xpl-button').at(1).text()).toBe('Remove');
  });

  it('Renders properly multiselect , user interaction', async () => {
    const wrapper = renderWrapper({
      ...customFieldProps,
      placeholder: 'vehicles',
      options: [
        { label: 'yes fire trucks', model: false },
        { label: 'sausage mobile', model: false },
      ],
      type: 'multi',
      fieldIndex: 17,
    });

    // Edit  field and validate event emitted with expected payload
    const editButton = wrapper.find('[data-test-edit-button]');
    await editButton.trigger('click');
    expect(EventBus.$emit.mock.calls[0][0]).toBe('field.edit');
    expect(EventBus.$emit.mock.calls[0]).toEqual(['field.edit', 17]);
    EventBus.$emit.mockReset();
  });

  it('Renders properly from default state type input text', async () => {
    const wrapper = renderWrapper({
      ...customFieldProps,
      placeholder: 'santa',
      type: 'text',
      fieldIndex: 997,
    });

    expect(wrapper.find('[data-test-placeholder-label]').text()).toBe('santa');
    expect(wrapper.find('[data-test-text-placeholder-input]').exists()).toBe(
      true
    );
    expect(wrapper.findAll('xpl-button').at(0).text()).toBe('Edit');
    expect(wrapper.findAll('xpl-button').at(1).text()).toBe('Remove');
  });

  it('Renders properly input text , user interaction', async () => {
    const wrapper = renderWrapper({
      ...customFieldProps,
      placeholder: 'santa',
      type: 'text',
      fieldIndex: 997,
    });

    // Edit  field and validate event emitted with expected payload
    const editButton = wrapper.find('[data-test-edit-button]');
    await editButton.trigger('click');
    expect(EventBus.$emit.mock.calls[0][0]).toBe('field.edit');
    expect(EventBus.$emit.mock.calls[0]).toEqual(['field.edit', 997]);
    EventBus.$emit.mockReset();
  });

  it('Renders properly from default state type rating', async () => {
    const { container } = render(CustomField, {
      props: {
        ...customFieldProps,
        placeholder: 'ham',
        type: 'rating',
        fieldIndex: 997,
        text: ['Bad', '', '', '', ''],
      },
      ...createDefaultMocks(),
    });

    await waitFor(() => {
      expect(screen.getByText('ham')).toBeInTheDocument();
    });
    expect(
      container.querySelector('[data-test-rating-low-label]')
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-test-rating-high-label]')
    ).toBeInTheDocument();

    expect(await screen.findByLabelText('1')).toBeInTheDocument();
    expect(await screen.findByLabelText('2')).toBeInTheDocument();
    expect(await screen.findByLabelText('3')).toBeInTheDocument();
    expect(await screen.findByLabelText('4')).toBeInTheDocument();
    expect(await screen.findByLabelText('5')).toBeInTheDocument();

    expect(
      container.querySelector('[data-test-edit-button]').textContent
    ).toContain('Edit');
    expect(
      container.querySelector('[data-test-remove-button]').textContent
    ).toContain('Remove');
  });

  it('Renders properly rating , user interaction', async () => {
    render(CustomField, {
      props: {
        ...customFieldProps,
        placeholder: 'ham',
        type: 'rating',
        fieldIndex: 333,
        text: ['Bad', '', '', '', ''],
      },
      ...createDefaultMocks(),
    });

    const radio3 = await screen.findByLabelText('3');
    fireEvent.click(radio3);

    await waitFor(() => {
      expect(radio3).toBeChecked();
    });

    const editButton = document.querySelector('[data-test-edit-button]');
    fireEvent.click(editButton);
    expect(EventBus.$emit.mock.calls[0][0]).toBe('field.edit');
    expect(EventBus.$emit.mock.calls[0]).toEqual(['field.edit', 333]);
    EventBus.$emit.mockReset();
  });

  it("Field shouldn't be editable or removable when locked", () => {
    const wrapper = renderWrapper({
      ...customFieldProps,
      placeholder: 'my school',
      type: 'text',
      locked: true,
      required: true,
    });

    const editButton = wrapper.find('[data-test-edit-button]');
    // edit button for the custom field should exist
    expect(editButton.exists()).toBe(true);
    // edit button should be disabled with the field is locked
    expect(getWrapperProps(editButton).disabled).toBe(true);

    const removeButton = wrapper.find('[data-test-remove-button]');
    expect(removeButton.exists()).toBe(true);
    // remove button should be disabled with the field is locked
    expect(getWrapperProps(removeButton).disabled).toBe(true);
  });
});
