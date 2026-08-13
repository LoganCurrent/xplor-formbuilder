import Calendar from '@/components/Calendar/Calendar.vue';
import authAxios from '@/api/AuthAxios';
import { mount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('configcat-js', () => ({
  getClient: jest.fn(),
  PollingMode: {},
}));

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('Calendar.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
    setupIntegrationsAuthAxiosGet({
      calendars: { calendar: [] },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('On clicking To Do, navigates to  sales page', async () => {
    const wrapper = mount(Calendar, {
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
