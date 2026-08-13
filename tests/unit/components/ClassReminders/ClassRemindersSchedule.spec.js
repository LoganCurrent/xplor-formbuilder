import * as api from '@/api';
import ClassRemindersSchedule from '@/components/ClassReminders/ClassRemindersSchedule.vue';
import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import moment from 'moment-timezone';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/api', () => ({
  getClassSchedule: jest.fn(),
  refreshSchedule: jest.fn(),
  updateClassDetail: jest.fn(),
  getClassReminderSettings: jest.fn(),
  updateClassRemindersSettings: jest.fn(),
}));

moment.tz.setDefault('America/New_York');

const MOCK_SCHEDULE = {
  schedule: [
    {
      day: moment().format('YYYY-MM-DD'), // Use today's date
      classes: [
        {
          id: 1,
          uuid: 'class-1',
          class_name: 'Yoga Class',
          instructor_first_name: 'John',
          instructor_last_name: 'Doe',
          start_time: '09:00:00',
          location_name: 'Studio A',
          virtual_link: 'https://zoom.us/j/123',
          playlist_link: 'https://spotify.com/playlist/123',
          active: 1,
        },
        {
          id: 2,
          uuid: 'class-2',
          class_name: 'Pilates Class',
          instructor_first_name: 'Jane',
          instructor_last_name: 'Smith',
          start_time: '10:00:00',
          location_name: 'Studio B',
          virtual_link: null,
          playlist_link: null,
          active: 0,
        },
      ],
    },
  ],
};

// Populated schedule where every class is already excluded (active: 0). With
// onCount === 0 the "Exclude All Classes" toggle renders ON, so turning it OFF
// exercises the "Include All Classes" branch of changeAllClassesStatus.
const MOCK_SCHEDULE_ALL_INACTIVE = {
  schedule: [
    {
      day: moment().format('YYYY-MM-DD'),
      classes: [
        {
          id: 1,
          uuid: 'class-1',
          class_name: 'Yoga Class',
          instructor_first_name: 'John',
          instructor_last_name: 'Doe',
          start_time: '09:00:00',
          location_name: 'Studio A',
          virtual_link: 'https://zoom.us/j/123',
          playlist_link: 'https://spotify.com/playlist/123',
          active: 0,
        },
        {
          id: 2,
          uuid: 'class-2',
          class_name: 'Pilates Class',
          instructor_first_name: 'Jane',
          instructor_last_name: 'Smith',
          start_time: '10:00:00',
          location_name: 'Studio B',
          virtual_link: null,
          playlist_link: null,
          active: 0,
        },
      ],
    },
  ],
};

const MOCK_SETTINGS = {
  settings: {
    enable: true,
  },
};

describe('ClassRemindersSchedule.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    jest.clearAllMocks();
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }

    api.getClassSchedule.mockResolvedValue(MOCK_SCHEDULE);
    api.getClassReminderSettings.mockResolvedValue(MOCK_SETTINGS);
    api.updateClassDetail.mockResolvedValue('Success');

    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  const renderComponent = () => {
    wrapper = render(ClassRemindersSchedule, {
      ...mocksOpts,
    });
    return wrapper;
  };

  it('renders the schedule and fetches initial data', async () => {
    renderComponent();
    await flushPromises();

    expect(screen.getByText('Your Class Schedule')).toBeInTheDocument();
    expect(screen.getByText('Yoga Class')).toBeInTheDocument();
    expect(screen.getByText('Pilates Class')).toBeInTheDocument();
    expect(api.getClassSchedule).toHaveBeenCalled();
    expect(api.getClassReminderSettings).toHaveBeenCalled();
  });

  it('toggles between This Week and Next Week views', async () => {
    renderComponent();
    await flushPromises();

    const nextWeekLink = screen.getByText('Next Week');
    await fireEvent.click(nextWeekLink);

    expect(nextWeekLink).toHaveClass('active');
    expect(screen.getByText('This Week')).not.toHaveClass('active');
  });

  it('handles Exclude All Classes toggle correctly', async () => {
    const { container } = renderComponent();
    await flushPromises();

    // Wait for the checkbox inside xpl-toggle to render
    let toggleSwitch;
    await waitFor(() => {
      toggleSwitch = container.querySelector(
        '.notifications-switch input[type="checkbox"]'
      );
      expect(toggleSwitch).toBeTruthy();
    });

    // Click the checkbox and manually dispatch a change event with the new checked state
    // The initial state is unchecked (notificationToggleStatus = false), so after click it becomes checked (true)
    toggleSwitch.checked = true;
    await fireEvent(toggleSwitch, new Event('change', { bubbles: true }));

    await waitFor(() => {
      expect(api.updateClassDetail).toHaveBeenCalledTimes(2);
    });

    expect(api.updateClassDetail).toHaveBeenCalledWith('class-1', {
      active: 0,
    });
    expect(api.updateClassDetail).toHaveBeenCalledWith('class-2', {
      active: 0,
    });

    expect(api.getClassSchedule).toHaveBeenCalledTimes(2); // Initial + after update
  });

  it('handles individual class toggle correctly', async () => {
    renderComponent();
    await flushPromises();

    const classCard = await screen.findByText('Yoga Class');
    expect(classCard).toBeInTheDocument();

    const card = classCard.closest('.bb-card');
    expect(card).toBeInTheDocument();

    const [switchContainer] = await screen.findAllByTestId('class-switch');
    expect(switchContainer).toBeInTheDocument();

    await waitFor(async () => {
      const toggle = switchContainer.querySelector('input[type="checkbox"]');
      expect(toggle).toBeTruthy();
      await fireEvent.click(toggle);
    });

    expect(api.updateClassDetail).toHaveBeenCalledWith('class-1', {
      active: false,
    });
  });

  it('handles refresh schedule button click', async () => {
    api.refreshSchedule.mockResolvedValue({ message: 'Schedule refreshed' });

    renderComponent();
    await flushPromises();

    const refreshButton = screen.getByText('Refresh Schedule');
    await fireEvent.click(refreshButton);

    expect(api.refreshSchedule).toHaveBeenCalled();
    expect(api.getClassSchedule).toHaveBeenCalledTimes(2); // Initial + after refresh
  });

  it('handles API errors gracefully', async () => {
    api.updateClassDetail.mockRejectedValue(new Error('API Error'));

    renderComponent();
    await flushPromises();

    const toggleSwitch = await screen.findByText('Exclude All Classes');
    await fireEvent.click(toggleSwitch);

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'error' })
    );
  });

  it('disables controls when toggle is loading', async () => {
    renderComponent();
    await flushPromises();

    api.updateClassDetail.mockImplementation(() => new Promise(() => {}));

    const toggleSwitch = await screen.findByText('Exclude All Classes');
    await fireEvent.click(toggleSwitch);

    expect(screen.getByText('Refresh Schedule')).toBeDisabled();
  });

  // Regression coverage for XPL-1284: with no classes on the schedule the
  // "Exclude All Classes" toggle is pinned ON, so a user click flips it OFF
  // and the handler must not fire a misleading "Include All Classes" banner.
  it('does not show an "Include All Classes" banner when the schedule is empty', async () => {
    api.getClassSchedule.mockResolvedValue({ schedule: [] });

    const { container } = renderComponent();
    await flushPromises();

    let toggleSwitch;
    await waitFor(() => {
      toggleSwitch = container.querySelector(
        '.notifications-switch input[type="checkbox"]'
      );
      expect(toggleSwitch).toBeTruthy();
    });

    toggleSwitch.checked = false;
    await fireEvent(toggleSwitch, new Event('change', { bubbles: true }));
    await flushPromises();

    // No classes exist, so no per-class update should be attempted...
    expect(api.updateClassDetail).not.toHaveBeenCalled();
    // ...and no success banner (especially not the opposite-of-intent one).
    expect(mocksOpts.mocks.$message).not.toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Success: Include All Classes' })
    );
    expect(mocksOpts.mocks.$message).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: 'success' })
    );
  });

  // XPL-1284: the catch path of changeAllClassesStatus previously never reset
  // notificationToggleStatusLoading, leaving the toggle, Refresh button and
  // Turn On/Off buttons permanently disabled after a failed update.
  it('re-enables controls after a failed Exclude All Classes update', async () => {
    api.updateClassDetail.mockRejectedValue(new Error('API Error'));

    const { container } = renderComponent();
    await flushPromises();

    let toggleSwitch;
    await waitFor(() => {
      toggleSwitch = container.querySelector(
        '.notifications-switch input[type="checkbox"]'
      );
      expect(toggleSwitch).toBeTruthy();
    });

    toggleSwitch.checked = true;
    await fireEvent(toggleSwitch, new Event('change', { bubbles: true }));
    await flushPromises();

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'error' })
    );
    expect(screen.getByText('Refresh Schedule')).not.toBeDisabled();
  });

  // XPL-1284 regression guard: the empty-schedule short-circuit must not
  // suppress the correct banner for a populated schedule.
  it('still shows the Exclude All Classes banner for a populated schedule', async () => {
    const { container } = renderComponent();
    await flushPromises();

    let toggleSwitch;
    await waitFor(() => {
      toggleSwitch = container.querySelector(
        '.notifications-switch input[type="checkbox"]'
      );
      expect(toggleSwitch).toBeTruthy();
    });

    toggleSwitch.checked = true;
    await fireEvent(toggleSwitch, new Event('change', { bubbles: true }));
    await flushPromises();

    expect(api.updateClassDetail).toHaveBeenCalled();
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Success: Exclude All Classes' })
    );
  });

  // XPL-1284 regression guard: the "Include All Classes" banner must still fire
  // on a populated schedule when the user turns the Exclude toggle OFF. The
  // populated path above only locks the "Exclude" string, so this covers the
  // opposite branch of changeAllClassesStatus.
  it('shows the Include All Classes banner when turning Exclude off on a populated schedule', async () => {
    api.getClassSchedule.mockResolvedValue(MOCK_SCHEDULE_ALL_INACTIVE);

    const { container } = renderComponent();
    await flushPromises();

    // Every class is excluded, so the toggle renders ON from load.
    let toggleSwitch;
    await waitFor(() => {
      toggleSwitch = container.querySelector(
        '.notifications-switch input[type="checkbox"]'
      );
      expect(toggleSwitch).toBeTruthy();
    });
    expect(toggleSwitch.checked).toBe(true);

    // Turn the toggle OFF -> include all classes.
    toggleSwitch.checked = false;
    await fireEvent(toggleSwitch, new Event('change', { bubbles: true }));
    await flushPromises();

    expect(api.updateClassDetail).toHaveBeenCalledWith('class-1', {
      active: 1,
    });
    expect(api.updateClassDetail).toHaveBeenCalledWith('class-2', {
      active: 1,
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Success: Include All Classes' })
    );
  });

  // XPL-1284: the empty-schedule fix disables the toggle and surfaces helper
  // text via the ApolloToggle "description" prop. The JS short-circuit is
  // covered above; this locks the user-visible UI half of the fix.
  it('disables the toggle and shows the empty-state helper text when the schedule is empty', async () => {
    api.getClassSchedule.mockResolvedValue({ schedule: [] });

    const { container } = renderComponent();
    await flushPromises();

    let toggleSwitch;
    await waitFor(() => {
      toggleSwitch = container.querySelector(
        '.notifications-switch input[type="checkbox"]'
      );
      expect(toggleSwitch).toBeTruthy();
    });

    expect(toggleSwitch).toBeDisabled();
    expect(
      screen.getByText('No classes on the schedule yet')
    ).toBeInTheDocument();
  });

  // XPL-1284 regression guard: the empty-state disabling/helper text must not
  // appear while the schedule is still loading. `schedule` starts as [], so a
  // length-only check would disable the toggle and flash "No classes on the
  // schedule yet" for every account during the initial fetch. The empty state
  // must only be asserted once the schedule has actually resolved with zero
  // classes, so the empty-state UI must stay hidden while loadingSchedule.
  it('keeps the toggle enabled and hides the helper text while the schedule is loading', async () => {
    // Never resolve the schedule fetch so the component stays in its loading
    // state for the duration of the assertions.
    api.getClassSchedule.mockImplementation(() => new Promise(() => {}));

    const { container } = renderComponent();

    let toggleSwitch;
    await waitFor(() => {
      toggleSwitch = container.querySelector(
        '.notifications-switch input[type="checkbox"]'
      );
      expect(toggleSwitch).toBeTruthy();
    });

    expect(toggleSwitch).not.toBeDisabled();
    expect(
      screen.queryByText('No classes on the schedule yet')
    ).not.toBeInTheDocument();
  });

  // XPL-1284 regression guard: the empty-state disabling/helper text must not
  // leak onto a populated schedule, where the toggle stays interactive.
  it('keeps the toggle enabled and hides the helper text for a populated schedule', async () => {
    const { container } = renderComponent();
    await flushPromises();

    let toggleSwitch;
    await waitFor(() => {
      toggleSwitch = container.querySelector(
        '.notifications-switch input[type="checkbox"]'
      );
      expect(toggleSwitch).toBeTruthy();
    });

    expect(toggleSwitch).not.toBeDisabled();
    expect(
      screen.queryByText('No classes on the schedule yet')
    ).not.toBeInTheDocument();
  });
});
