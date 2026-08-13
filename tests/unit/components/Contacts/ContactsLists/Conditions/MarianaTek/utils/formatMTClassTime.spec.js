import formatMTClassTime from '@/components/Contacts/ContactLists/Conditions/MarianaTek/utils/formatMTClassTime';

// Create store mock factory to avoid hoisting issues
const createMockStore = () => {
  return {
    getters: {
      currentTimezone: 'America/Chicago',
      featureFlags: {
        mtClassTime12HourFormat: true,
      },
    },
  };
};

jest.mock('@/store', () => createMockStore());

describe('formatMTClassTime', () => {
  it('should format class time names correctly', () => {
    const formattedTime = formatMTClassTime('0000-01-01T04:00:00Z');

    const isDST = new Date()
      .toLocaleString('en-US', {
        timeZone: 'America/Chicago',
        timeZoneName: 'short',
      })
      .includes('CDT');

    expect(formattedTime).toBe(isDST ? '11:00 PM' : '10:00 PM');
  });

  it('should not format class time names if 12-hour format is not enabled', () => {
    const store = require('@/store');
    store.getters.featureFlags.mtClassTime12HourFormat = false;

    const formattedTime = formatMTClassTime('0000-01-01T04:00:00Z');
    expect(formattedTime).toBe('0000-01-01T04:00:00Z');
  });
});
