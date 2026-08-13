import sortClassTimes from '@/components/Contacts/ContactLists/Conditions/MarianaTek/utils/sortClassTimes';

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

describe('sortClassTimes', () => {
  it('should sort class times in descending order', () => {
    const classTimes = {
      0: { name: '2025-03-13T14:00:00Z' },
      1: { name: '2025-03-13T11:00:00Z' },
      2: { name: '2025-03-13T10:00:00Z' },
      3: { name: '2025-03-13T13:00:00Z' },
      4: { name: '2025-03-13T12:00:00Z' },
    };

    const sortedTimes = sortClassTimes(classTimes);

    expect(sortedTimes).toEqual({
      0: { name: '2025-03-13T10:00:00Z' },
      1: { name: '2025-03-13T11:00:00Z' },
      2: { name: '2025-03-13T12:00:00Z' },
      3: { name: '2025-03-13T13:00:00Z' },
      4: { name: '2025-03-13T14:00:00Z' },
    });
  });

  it('should return an empty object if the classTimes object is empty', () => {
    const classTimes = {};
    const sortedTimes = sortClassTimes(classTimes);
    expect(sortedTimes).toEqual({});
  });

  it('should return an empty object if the classTimes object is not an object', () => {
    const classTimes = 'not an object';
    const sortedTimes = sortClassTimes(classTimes);
    expect(sortedTimes).toEqual({});
  });

  it('should return the classTimes object if 12-hour format is disabled', () => {
    const store = require('@/store');
    store.getters.featureFlags.mtClassTime12HourFormat = false;
    const classTimes = {
      0: { name: '2025-03-13T14:00:00Z' },
      1: { name: '2025-03-13T11:00:00Z' },
      2: { name: '2025-03-13T10:00:00Z' },
    };
    const sortedTimes = sortClassTimes(classTimes);
    expect(sortedTimes).toEqual(classTimes);
  });
});
