import { setIntercomVisibility } from '../../../src/utils/setIntercomVisibility';

describe('setIntercomVisibility with vendor logic', () => {
  let store;

  beforeEach(() => {
    jest.useFakeTimers();
    global.window.Intercom = jest.fn();

    store = {
      getters: {
        currentUserActiveVendor: 'membr',
      },
    };
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    jest.resetAllMocks();
    delete global.window.Intercom;
  });

  it('should hide the Intercom launcher when the vendor is membr', () => {
    setIntercomVisibility(true);

    jest.advanceTimersByTime(1000);

    expect(global.window.Intercom).toHaveBeenCalledWith('update', {
      hide_default_launcher: true,
    });
  });

  it('should not hide the Intercom launcher when the vendor is not membr', () => {
    store.getters.currentUserActiveVendor = 'other-vendor';

    setIntercomVisibility(false);

    jest.advanceTimersByTime(1000);

    expect(global.window.Intercom).toHaveBeenCalled();
  });
});
