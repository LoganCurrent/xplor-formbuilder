import { render, fireEvent, screen } from '@testing-library/vue';
import SelectionField from '@/components/Contacts/ContactLists/Conditions/Fields/SelectionField';
import { createDefaultMocks } from 'tests/test-helpers';

describe('SelectionField.vue', () => {
  it('Renders properly without all option ', async () => {
    render(SelectionField, {
      ...createDefaultMocks(),
      stubs: {
        transition: false,
      },
      propsData: {
        descLabel: 'Any of the following candy',
        filterOption: '',
        choice: [],
        options: [
          {
            name: 'snickers',
            id: '22',
          },
          {
            name: 'twix',
            id: '21',
          },
          {
            name: 'necco wafer',
            id: '23',
          },
        ],
        selectKey: 'id',
      },
    });

    const excludeRadioInput = await screen.findByLabelText(
      'Any except the following'
    );
    expect(excludeRadioInput).toBeInTheDocument();

    const [apolloSelect] = await screen.findAllByPlaceholderText('Select');
    expect(apolloSelect).toBeInTheDocument();
    fireEvent.click(apolloSelect.querySelector('.input-click-handler'));

    const twixOption = await screen.findByText('twix');
    expect(twixOption).toBeInTheDocument();
    fireEvent.click(twixOption);

    const selectedOptions = await screen.findAllByText('twix');
    expect(selectedOptions).toHaveLength(1);
  });
});
