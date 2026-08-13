import TimeFrameField from '@/components/Contacts/ContactLists/Conditions/Fields/TimeFrameField';
import { render, fireEvent, screen } from '@testing-library/vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('TimeFrameField.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
  });

  it('Sanity test', () => {
    expect(true).toBe(true);
  });

  it('Renders properly atleast future selcted 99 input', async () => {
    render(TimeFrameField, {
      ...mocksOpts,
      propsData: {
        fieldIndex: '2',
        title: 'When did you last eat a pumpkin?',
        fieldStep: '77',
        id: 22,
        valueOne: '',
        selectedOption: '',
        futureLabel: 'days',
        pastLabel: 'days ago',
        hideTimeType: false,
        goalList: false,
      },
    });

    expect(
      await screen.findByText('When did you last eat a pumpkin?')
    ).toBeInTheDocument();
    expect(await screen.findByText('77')).toBeInTheDocument();

    const relativeToToday = await screen.findByLabelText('Relative to today');
    fireEvent.click(relativeToToday);
    expect(await screen.findByText('RELATIVE TO TODAY')).toBeInTheDocument();

    const [atLeast] = await screen.findAllByLabelText('At least');
    fireEvent.click(atLeast);

    const input = await screen
      .findByRole('spinbutton', { name: /atleast|days/i })
      .catch(() => document.querySelector('[name="atleast-future-input"]'));
    expect(input).toBeTruthy();
  });

  it('Renders properly hiding static', async () => {
    render(TimeFrameField, {
      ...mocksOpts,
      propsData: {
        fieldIndex: '2',
        title: 'When did you last eat a pumpkin?',
        fieldStep: '77',
        id: 22,
        valueOne: '',
        selectedOption: '',
        futureLabel: 'days',
        pastLabel: 'days ago',
        hideTimeType: 'static',
        goalList: false,
      },
    });

    expect(
      await screen.findByText('When did you last eat a pumpkin?')
    ).toBeInTheDocument();
    expect(await screen.findByText('77')).toBeInTheDocument();
    expect(
      screen.queryByLabelText('Relative to today')
    ).not.toBeInTheDocument();
    expect(await screen.findByText('RELATIVE TO TODAY')).toBeInTheDocument();
  });

  it('Renders properly with description field', async () => {
    render(TimeFrameField, {
      ...mocksOpts,
      propsData: {
        fieldIndex: '1',
        title: 'When Did These Visits Occur?',
        fieldStep: '2',
        id: 22,
        valueOne: '',
        selectedOption: 'allTime',
        futureLabel: 'days',
        pastLabel: 'days ago',
        hideTimeType: 'relative',
        showTimeType: 'static',
        goalList: false,
        descLabel: 'Data limited to the last 2 years',
        showLabel: true,
      },
    });

    expect(await screen.findByText('STATIC TIME FRAME')).toBeInTheDocument();
    expect(
      await screen.findByText('When Did These Visits Occur?')
    ).toBeInTheDocument();
    expect(await screen.findByText('2')).toBeInTheDocument();

    const allTime = await screen.findByLabelText('All time');
    fireEvent.click(allTime);

    expect(
      await screen.findByText('Data limited to the last 2 years')
    ).toBeInTheDocument();
  });

  it('Renders properly without description field', async () => {
    render(TimeFrameField, {
      ...mocksOpts,
      propsData: {
        fieldIndex: '1',
        title: 'When Did These Visits Occur?',
        fieldStep: '2',
        id: 22,
        valueOne: '',
        selectedOption: '',
        futureLabel: 'days',
        pastLabel: 'days ago',
        hideTimeType: 'relative',
        showTimeType: 'static',
        goalList: false,
        descLabel: 'Data limited to the last 2 years',
        showLabel: false,
      },
    });

    expect(await screen.findByText('STATIC TIME FRAME')).toBeInTheDocument();
    expect(
      await screen.findByText('When Did These Visits Occur?')
    ).toBeInTheDocument();
    expect(document.querySelector('.desc-container')).toBeFalsy();
  });

  it('Displays correct description for "At least" option in relative past', async () => {
    render(TimeFrameField, {
      ...mocksOpts,
      propsData: {
        fieldIndex: '2',
        title: 'When Did These Visits Occur?',
        fieldStep: '2',
        id: 22,
        valueOne: '',
        selectedOption: '',
        futureLabel: 'days',
        pastLabel: 'days ago',
        hideTimeType: false,
        goalList: false,
      },
    });

    expect(
      await screen.findByText('When Did These Visits Occur?')
    ).toBeInTheDocument();

    const relativeToToday = await screen.findByLabelText('Relative to today');
    expect(relativeToToday).toBeInTheDocument();
    fireEvent.click(relativeToToday);

    // Two "At least" options (future and past); we want the past one for this description
    const atLeastOptions = await screen.findAllByLabelText('At least');
    expect(atLeastOptions.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(atLeastOptions[atLeastOptions.length - 1]);

    expect(
      await screen.findByText(/Today is at least 0 days ago/)
    ).toBeInTheDocument();
    expect(await screen.findByText('RELATIVE TO TODAY')).toBeInTheDocument();
  });
});
