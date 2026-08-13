import { render, fireEvent, screen } from '@testing-library/vue';
import BooleanField from '@/components/Contacts/ContactLists/Conditions/Fields/BooleanField';
import { createDefaultMocks } from 'tests/test-helpers';

describe('BooleanField.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
  });

  it('Renders properly', async () => {
    render(BooleanField, {
      propsData: {
        fieldIndex: '0',
        title: 'Do you like doughnuts',
        fieldStep: '22',
        yesText: 'I like doughnuts',
        noText: 'I hate doughnuts',
        descLabel: 'What is your stance on doughnuts',
        showLabel: true,
        selection: true,
        id: '334',
      },
      ...mocksOpts,
    });

    const cardCondition = await screen.findByText('Do you like doughnuts');
    expect(cardCondition).toBeInTheDocument();

    const yesRadio = await screen.findByLabelText('I like doughnuts');
    expect(yesRadio).toBeInTheDocument();
    const noRadio = await screen.findByLabelText('I hate doughnuts');
    expect(noRadio).toBeInTheDocument();
    fireEvent.click(yesRadio);
    expect(yesRadio).toBeChecked();
  });

  it('Renders properly after no selected', async () => {
    render(BooleanField, {
      propsData: {
        fieldIndex: '0',
        title: 'Do you like doughnuts',
        fieldStep: '22',
        yesText: 'I like doughnuts',
        noText: 'I hate doughnuts',
        descLabel: 'What is your stance on doughnuts',
        showLabel: true,
        selection: '',
        id: '334',
      },
      ...mocksOpts,
    });

    const wrapper = await screen.findByText('Do you like doughnuts');
    expect(wrapper).toBeInTheDocument();

    const yesRadio = await screen.findByLabelText('I like doughnuts');
    expect(yesRadio).toBeInTheDocument();
    const noRadio = await screen.findByLabelText('I hate doughnuts');
    expect(noRadio).toBeInTheDocument();
    fireEvent.click(noRadio);
    expect(noRadio).toBeChecked();
  });
});
