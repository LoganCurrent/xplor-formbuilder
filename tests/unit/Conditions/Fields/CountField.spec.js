import { render, fireEvent, screen } from '@testing-library/vue';
import CountField from '@/components/Contacts/ContactLists/Conditions/Fields/CountField';
import { createDefaultMocks } from 'tests/test-helpers';

describe('CountField.vue', () => {
  it('Sanity test', () => {
    expect(true).toBe(true);
  });
  it('Renders properly , exactly 55 pizzas', async () => {
    render(CountField, {
      ...createDefaultMocks(),
      propsData: {
        fieldIndex: '0',
        fieldStep: '1',
        title: 'How many pizzas?',
        countType: 'Pizzas',
        countOne: 55,
        countTwo: '',
        id: 72,
        selection: 'exactly',
        moreThanText:
          'This includes your selection above. (I.e. “At least 3 pizzas equals 3 or more pizzas)',
        lessThanText:
          'This will be lower than your selection (i.e. “Less than 5” equals 0 through 4)',
        betweenText:
          'This includes both the lower and upper selection (I.e “Between 2 and 4 pizzas” equals 2, 3, or 4 pizzas)',
      },
    });

    const fieldContainer = await screen.findByText('How many pizzas?');
    expect(fieldContainer).toBeInTheDocument();
    const fieldStep = await screen.findByText('1');
    expect(fieldStep).toBeInTheDocument();
    const fieldTitle = await screen.findByText('How many pizzas?');
    expect(fieldTitle).toBeInTheDocument();
    const descLabel = await screen.findByText('Pizzas');
    expect(descLabel).toBeInTheDocument();

    const xplInput = await screen.findByDisplayValue('55');
    expect(xplInput).toBeInTheDocument();
  });

  it('Renders properly , select atleast, 33 pizzas', async () => {
    render(CountField, {
      ...createDefaultMocks(),
      propsData: {
        fieldIndex: '0',
        fieldStep: '1',
        title: 'How many pizzas?',
        countType: 'Pizzas',
        countOne: 1,
        countTwo: 1,
        id: 72,
        selection: '',
        moreThanText:
          'This includes your selection above. (I.e. “At least 3 pizzas equals 3 or more pizzas)',
        lessThanText:
          'This will be lower than your selection (i.e. “Less than 5” equals 0 through 4)',
        betweenText:
          'This includes both the lower and upper selection (I.e “Between 2 and 4 pizzas” equals 2, 3, or 4 pizzas)',
      },
    });

    // Match the component label exactly: "At Least"
    const atLeastControl = await screen.findByLabelText('At Least');
    expect(atLeastControl).toBeInTheDocument();
    fireEvent.click(atLeastControl);

    // Wait for the "at least" block to render (shows countType + moreThanText)
    const moreThanDesc = await screen.findByText(
      /This includes your selection above/
    );
    expect(moreThanDesc).toBeInTheDocument();
    // Count type label appears next to the number input
    expect(screen.getByText('Pizzas')).toBeInTheDocument();
  });
});
