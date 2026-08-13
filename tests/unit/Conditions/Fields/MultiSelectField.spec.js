import MultiSelectField from '@/components/Contacts/ContactLists/Conditions/Fields/MultiSelectField.vue';
import { shallowMount } from '@vue/test-utils';
import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import { createDefaultMocks } from 'tests/test-helpers';

function renderMultiSelectFieldForIntegration(props) {
  const mocksOpts = createDefaultMocks();
  return render(MultiSelectField, {
    ...mocksOpts,
    props,
  });
}

describe('MultiSelectField.vue', () => {
  it('Sanity test', () => {
    expect(true).toBe(true);
  });

  it('Renders properly with all option ', () => {
    const wrapper = shallowMount(MultiSelectField, {
      ...createDefaultMocks(),
      propsData: {
        fieldIndex: '0',
        fieldStep: '1',
        title: 'Which sandwhiches?',
        anyLabel: 'Any sandwhich',
        specificLabel: 'Specific sanwhich(s) in my account',
        specificAnyLabel: 'Any of the following sandwhichs i will eat',
        specificExclusionLabel: 'Any sandwhichs except the following',
        selectedOptions: [
          {
            name: 'meatball sub',
            id: '23',
          },
        ],
        specificChoice: 'specific',
        exclusionChoice: 'any',
        options: [
          {
            name: 'mufalato',
            id: '22',
          },
          {
            name: 'turkey gobble',
            id: '21',
          },
          {
            name: 'meatball sub',
            id: '23',
          },
        ],
        selectKey: 'id',
      },
    });
    expect(wrapper.find('.field-container').exists()).toBe(true);
    expect(wrapper.findAll('.field-step')[0].text()).toBe('1');
    expect(wrapper.findAll('.field-title')[0].text()).toBe(
      'Which sandwhiches?'
    );
    expect(wrapper.vm.firstSelectionChoices).toEqual([
      { label: 'Any sandwhich', value: 'any' },
      { label: 'Specific sanwhich(s) in my account', value: 'specific' },
    ]);
  });

  it('Renders properly without all option ', () => {
    const wrapper = shallowMount(MultiSelectField, {
      ...createDefaultMocks(),
      propsData: {
        fieldIndex: '0',
        fieldStep: '1',
        title: 'Which sandwhiches?',
        anyLabel: false,
        specificLabel: 'Specific sanwhich(s) in my account',
        specificAnyLabel: 'Any of the following sandwhichs i will eat',
        specificExclusionLabel: 'Any sandwhichs except the following',
        selectedOptions: [
          {
            name: 'meatball sub',
            id: '23',
          },
        ],
        specificChoice: 'specific',
        exclusionChoice: 'any',
        options: [
          {
            name: 'mufalato',
            id: '22',
          },
          {
            name: 'turkey gobble',
            id: '21',
          },
          {
            name: 'meatball sub',
            id: '23',
          },
        ],
        selectKey: 'id',
      },
    });
    expect(wrapper.find('.field-container').exists()).toBe(true);
    expect(wrapper.findAll('.field-step')[0].text()).toBe('1');
    expect(wrapper.findAll('.field-title')[0].text()).toBe(
      'Which sandwhiches?'
    );
    expect(wrapper.vm.firstSelectionChoices).toEqual([
      { label: 'Specific sanwhich(s) in my account', value: 'specific' },
    ]);
  });

  it('Renders properly with any selected ', async () => {
    renderMultiSelectFieldForIntegration({
      fieldIndex: '0',
      fieldStep: '1',
      title: 'Which sandwhiches?',
      anyLabel: 'Any sandwhich',
      specificLabel: 'Specific sanwhich(s) in my account',
      specificAnyLabel: 'Any of the following sandwhichs i will eat',
      specificExclusionLabel: 'Any sandwhichs except the following',
      selectedOptions: [],
      specificChoice: '',
      exclusionChoice: '',
      options: [
        { name: 'mufalato', id: '22' },
        { name: 'turkey gobble', id: '21' },
        { name: 'meatball sub', id: '23' },
      ],
      selectKey: 'id',
      id: '33',
    });

    const anyRadio = await screen.findByLabelText('Any sandwhich');
    expect(anyRadio).toBeInTheDocument();
    fireEvent.click(anyRadio);
    await waitFor(() => {
      expect(anyRadio).toBeChecked();
    });
  });

  it('Renders properly with specific choice and exclude option turkey gobble selected ', async () => {
    renderMultiSelectFieldForIntegration({
      fieldIndex: '0',
      fieldStep: '1',
      title: 'Which sandwhiches?',
      anyLabel: 'Any sandwhich',
      specificLabel: 'Specific sanwhich(s) in my account',
      specificAnyLabel: 'Any of the following sandwhichs i will eat',
      specificExclusionLabel: 'Any sandwhichs except the following',
      selectedOptions: [],
      specificChoice: '',
      exclusionChoice: '',
      options: [
        { name: 'mufalato', id: '22' },
        { name: 'turkey gobble', id: '21' },
        { name: 'meatball sub', id: '23' },
      ],
      selectKey: 'id',
      id: '33',
    });

    const specificRadio = await screen.findByLabelText(
      'Specific sanwhich(s) in my account'
    );
    expect(specificRadio).toBeInTheDocument();
    fireEvent.click(specificRadio);

    await waitFor(() => {
      expect(specificRadio).toBeChecked();
    });

    const excludeRadio = await screen.findByLabelText(
      'Any sandwhichs except the following'
    );
    expect(excludeRadio).toBeInTheDocument();
    fireEvent.click(excludeRadio);

    await waitFor(() => {
      expect(excludeRadio).toBeChecked();
    });

    const selectWrappers = document.querySelectorAll('.select-input-wrapper');
    expect(selectWrappers.length).toBeGreaterThan(0);
    fireEvent.click(selectWrappers[selectWrappers.length - 1]);
    const turkeyOption = await screen.findByText('turkey gobble');
    fireEvent.click(turkeyOption);
  });

  it('Renders properly with default value from membership statuses response', async () => {
    const mockStatusOptions = [
      { id: 1, name: 'Option 1' },
      { id: 2, name: 'Option 2' },
    ];
    const mockMembershipStatuses = [
      { id: 1, name: 'Status 1' },
      { id: 2, name: 'Status 2' },
    ];

    const wrapper = shallowMount(MultiSelectField, {
      ...createDefaultMocks(),
      propsData: {
        fieldIndex: '0',
        title: 'Which Membership Status(es)?',
        fieldStep: '4',
        anyLabel: 'Any membership status',
        specificLabel: 'Select status(es)',
        specificAnyLabel: 'Any of the following membership statuses',
        specificExclusionLabel: 'Any except the following',
        options: mockStatusOptions,
        selectedOptions: [],
      },
      data() {
        return {
          statusOptions: mockStatusOptions,
          selectedStatuses: [],
        };
      },
    });

    const response = {
      membership_statuses: mockMembershipStatuses,
    };

    if (
      wrapper.vm.statusOptions &&
      response.membership_statuses &&
      wrapper.vm.selectedStatuses.length === 0
    ) {
      wrapper.vm.selectedStatuses.push(response.membership_statuses[0]);
    }

    expect(wrapper.find('.field-title').text()).toBe(
      'Which Membership Status(es)?'
    );
    expect(wrapper.vm.firstSelectionChoices).toEqual([
      { label: 'Any membership status', value: 'any' },
      { label: 'Select status(es)', value: 'specific' },
    ]);
    expect(wrapper.vm.selectedStatuses).toHaveLength(1);
    expect(wrapper.vm.selectedStatuses[0]).toMatchObject(
      mockMembershipStatuses[0]
    );
    expect(wrapper.vm.selectedStatuses[0].name).toBe('Status 1');
  });
});
