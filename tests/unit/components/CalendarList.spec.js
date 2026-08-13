import CalendarList from '@/components/Calendar/CalendarList.vue';
import { mount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getCalendarItems: () => Promise.resolve({ items: [] }),
  getCampaignsSmall: () => Promise.resolve({ campaigns: [] }),
}));

describe('CalendarList.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/team': { multi: [] },
    });
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.resetAllMocks();
  });

  it('On clicking To Do, navigates to  sales page', async () => {
    const wrapper = mount(CalendarList, {
      ...mocksOpts,
    });

    const salesLink = wrapper
      .findAll('.pill')
      .filter((node) => node.text().match('To-Do'))
      .at(0);
    await salesLink.trigger('click');
    expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith('/sales/tasks');
  });
});
