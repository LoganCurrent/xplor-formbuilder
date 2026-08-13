import { render, fireEvent, screen } from '@testing-library/vue';
import { createDefaultMocks } from 'tests/test-helpers';
import MTLastVisit from '@/components/Contacts/ContactLists/Conditions/MarianaTek/MTLastVisit.vue';

describe('MTLastVisit.vue', () => {
  it('renders properly with user inputs', async () => {
    render(MTLastVisit, {
      props: {
        condition: {},
      },
      ...createDefaultMocks({
        featureFlags: {
          newCustomAutomationSegment: true,
        },
      }),
    });

    const relativeToTodayControl =
      await screen.findByLabelText('Relative to today');
    expect(relativeToTodayControl).toBeInTheDocument();
    fireEvent.click(relativeToTodayControl);

    await screen.findByText('IN THE PAST');
    const withinTheLastOption = await screen.findByLabelText('Within the last');
    expect(withinTheLastOption).toBeInTheDocument();
    fireEvent.click(withinTheLastOption);

    const visitCondition = await screen.findByText('Specific type of visits');
    fireEvent.click(visitCondition);
    expect(visitCondition).toBeInTheDocument();

    const saveCondition = await screen.findByText('Save Condition');
    expect(saveCondition).toBeInTheDocument();
    expect(saveCondition).not.toBeDisabled();
  });
});
