import DataTable from '@/components/Contacts/AllContacts/DataTable.vue';
import authAxios from '@/api/AuthAxios';
import { shallowMount } from '@vue/test-utils';
import EventBus from '@/event-bus';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
  $on: jest.fn(),
  $off: jest.fn(),
}));

describe('DataTable.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'contacts/': { contacts: { data: [], current_page: 1 } },
    });
    setupIntegrationsAuthAxiosPost({
      'contacts/delete-multiple': { message: 'Success' },
      'contacts/subscribe/': { message: 'Subscribed' },
      'contacts/unsubscribe/': { message: 'Unsubscribed' },
    });
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  describe('DataTable.vue - Sorting', () => {
    let wrapper;

    const createWrapper = (overrides = {}) => {
      return shallowMount(DataTable, {
        ...mocksOpts,
        stubs: ['router-link'],
        data() {
          return {
            sorting: {
              email_subscription: 'asc',
              sms_subscription: 'asc',
            },
            sortPageFilterVal: '',
            query: '',
          };
        },
        ...overrides,
      });
    };

    beforeEach(() => {
      wrapper = createWrapper();
    });

    afterEach(() => {
      wrapper.unmount();
    });

    it('sorts by email subscription in ascending order', async () => {
      const fetchSpy = jest.spyOn(wrapper.vm, 'fetchContacts');
      wrapper.vm.sort('email_subscription');

      expect(wrapper.vm.sorting.email_subscription).toBe('desc');
      expect(fetchSpy).toHaveBeenCalledWith(0, 'email_subscription-desc', '');
    });

    it('sorts by email subscription in descending order', async () => {
      await wrapper.setData({
        sorting: {
          email_subscription: 'desc',
        },
      });

      const fetchSpy = jest.spyOn(wrapper.vm, 'fetchContacts');
      wrapper.vm.sort('email_subscription');

      expect(wrapper.vm.sorting.email_subscription).toBe('asc');
      expect(fetchSpy).toHaveBeenCalledWith(0, 'email_subscription-asc', '');
    });

    it('sorts by SMS subscription in ascending order', async () => {
      const fetchSpy = jest.spyOn(wrapper.vm, 'fetchContacts');
      wrapper.vm.sort('sms_subscription');

      expect(wrapper.vm.sorting.sms_subscription).toBe('desc');
      expect(fetchSpy).toHaveBeenCalledWith(0, 'sms_subscription-desc', '');
    });

    it('sorts by SMS subscription in descending order', async () => {
      await wrapper.setData({
        sorting: {
          sms_subscription: 'desc',
        },
      });

      const fetchSpy = jest.spyOn(wrapper.vm, 'fetchContacts');
      wrapper.vm.sort('sms_subscription');

      expect(wrapper.vm.sorting.sms_subscription).toBe('asc');
      expect(fetchSpy).toHaveBeenCalledWith(0, 'sms_subscription-asc', '');
    });
  });

  describe('DataTable.vue - contactActionLabel', () => {
    let wrapper;

    const createWrapper = () => {
      return shallowMount(DataTable, {
        ...mocksOpts,
        stubs: ['router-link'],
        data() {
          return {
            sorting: {
              email_subscription: 'asc',
              sms_subscription: 'asc',
            },
            sortPageFilterVal: '',
            query: '',
          };
        },
      });
    };

    afterEach(() => {
      if (wrapper) {
        wrapper.unmount();
      }
    });

    it('should return "Archive Selected"', () => {
      wrapper = createWrapper();
      expect(wrapper.vm.contactActionLabel).toBe('Archive Selected');
    });
  });

  describe('DataTable.vue - removeContacts', () => {
    let wrapper;
    let confirmMock;
    let originalConfirm;

    const createWrapper = () => {
      return shallowMount(DataTable, {
        ...mocksOpts,
        stubs: ['router-link'],
        data() {
          return {
            sorting: {
              email_subscription: 'asc',
              sms_subscription: 'asc',
            },
            sortPageFilterVal: '',
            query: '',
            contacts: {
              data: [
                { id: 1, uuid: 'uuid-1', selected: true },
                { id: 2, uuid: 'uuid-2', selected: true },
              ],
            },
          };
        },
      });
    };

    beforeEach(() => {
      originalConfirm = window.confirm;
      confirmMock = jest.fn(() => true);
      window.confirm = confirmMock;
    });

    afterEach(() => {
      if (wrapper) {
        wrapper.unmount();
      }
      window.confirm = originalConfirm;
      jest.clearAllMocks();
    });

    it('should show confirm message with "archive" actionType', () => {
      wrapper = createWrapper();
      wrapper.vm.removeContacts();

      expect(confirmMock).toHaveBeenCalled();
      const confirmMessage = confirmMock.mock.calls[0][0];
      expect(confirmMessage).toContain('archive');
    });
  });

  describe('DataTable.vue - Segment Refresh', () => {
    let wrapper;
    let confirmMock;
    let originalConfirm;

    const createWrapper = () => {
      return shallowMount(DataTable, {
        ...mocksOpts,
        stubs: ['router-link'],
        data() {
          return {
            sorting: {
              email_subscription: 'asc',
              sms_subscription: 'asc',
            },
            sortPageFilterVal: '',
            query: '',
            contacts: {
              data: [
                { id: 1, uuid: 'uuid-1', selected: true },
                { id: 2, uuid: 'uuid-2', selected: true },
              ],
            },
          };
        },
      });
    };

    beforeEach(() => {
      originalConfirm = window.confirm;
      confirmMock = jest.fn(() => true);
      window.confirm = confirmMock;
      jest.clearAllMocks();
    });

    afterEach(() => {
      if (wrapper) {
        wrapper.unmount();
      }
      window.confirm = originalConfirm;
      jest.clearAllMocks();
    });

    it('should emit contacts.segments.refresh after successfully removing contacts', async () => {
      wrapper = createWrapper();

      await wrapper.vm.removeContacts();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'contacts/delete-multiple',
        expect.objectContaining({
          contact_ids: expect.any(String),
        })
      );
      expect(EventBus.$emit).toHaveBeenCalledWith('contacts.segments.refresh');
    });

    it('should emit contacts.segments.refresh after successfully subscribing contacts', async () => {
      wrapper = createWrapper();

      await wrapper.vm.subscribeContacts();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'contacts/subscribe/',
        expect.objectContaining({
          contact_ids: expect.any(String),
        })
      );
      expect(EventBus.$emit).toHaveBeenCalledWith('contacts.segments.refresh');
    });

    it('should emit contacts.segments.refresh after successfully unsubscribing contacts', async () => {
      wrapper = createWrapper();

      await wrapper.vm.unsubscribeContacts();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'contacts/unsubscribe/',
        expect.objectContaining({
          contact_ids: expect.any(String),
        })
      );
      expect(EventBus.$emit).toHaveBeenCalledWith('contacts.segments.refresh');
    });
  });
});
