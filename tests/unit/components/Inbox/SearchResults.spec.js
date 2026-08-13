import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import SearchResults from '@/components/Inbox/SearchResults.vue';

/** Fresh threads each call — selectContact mutates threads['new-message']. */
function createBaseThreads() {
  return {
    'new-message': {
      contact_id: 'new-message',
      email: '',
      first_name: '',
      last_name: '',
      created_at: '2025-01-01T14:48:00.000Z',
      body: '',
      unread: false,
      uuid: 'new-message',
    },
  };
}

describe('SearchResults.vue', () => {
  let wrapper;

  beforeEach(() => {
    wrapper = mount(SearchResults, {
      propsData: {
        contacts: [
          {
            id: 1234,
            uuid: 'test-1',
            email: 'john@xplor.com',
            first_name: 'John',
            fullname: 'John Doe',
            source: 'brandbot',
            status: 'active',
            contact_method: 'email',
            unsubscribed_at: null,
            unsubscribed_sms_at: null,
            unsubscribed_reason: null,
            created_at: '2025-01-13 10:08:16',
            parent_id: null,
            brandbot_phone: 'phone-number',
          },
        ],
        query: 'Jane',
        loading: false,
        threads: createBaseThreads(),
        includeContactMobilePhone: false,
      },
    });
  });

  afterEach(() => jest.clearAllMocks());

  it('Should render Dropdown with Search results label', async () => {
    const dropdown = wrapper.find('[data-testid="inbox-dropdown"]');
    expect(dropdown.exists()).toBe(true);

    const header = wrapper.find('[data-testid="dropdown-header"]');
    expect(header.text()).toContain("1 result for 'Jane'");
  });

  it('Should render contacts full name, phone and created at information', async () => {
    const items = wrapper.findAll('[data-testid="inbox-dropdown-item"]');
    expect(items.length).toEqual(1);

    const firstResult = items.at(0).text();
    expect(firstResult).toContain('John Doe');
    expect(firstResult).toContain('phone-number');
    expect(firstResult).toContain('Created at: 01/25');
  });

  it('Should render loader when loading data', async () => {
    expect(wrapper.find('[data-testid="inbox-dropdown-loader"]').exists()).toBe(
      false
    );
    wrapper = mount(SearchResults, {
      propsData: {
        contacts: [],
        query: 'Jane',
        loading: true,
        threads: {},
        includeContactMobilePhone: false,
      },
    });
    await nextTick();

    expect(wrapper.find('[data-testid="inbox-dropdown-loader"]').exists()).toBe(
      true
    );
  });

  describe('includeContactMobilePhone', () => {
    it('shows validated number, Opted In when subscribed and brandbot_phone set', () => {
      wrapper = mount(SearchResults, {
        propsData: {
          includeContactMobilePhone: true,
          query: 'x',
          loading: false,
          threads: createBaseThreads(),
          contacts: [
            {
              id: 1,
              uuid: 'u1',
              fullname: 'A B',
              brandbot_phone: '+15550001111',
              mobile_phone: '5550002222',
              created_at: '2025-01-13 10:08:16',
              unsubscribed_sms_at: null,
            },
          ],
        },
      });
      expect(wrapper.find('[data-testid="dropdown-phone"]').text()).toContain(
        '+15550001111'
      );
      expect(wrapper.find('[data-testid="dropdown-sms-opt"]').text()).toContain(
        'Opted In'
      );
    });

    it('shows Unvalidated number when only mobile_phone', () => {
      wrapper = mount(SearchResults, {
        propsData: {
          includeContactMobilePhone: true,
          query: 'x',
          loading: false,
          threads: createBaseThreads(),
          contacts: [
            {
              id: 1,
              uuid: 'u1',
              fullname: 'A B',
              brandbot_phone: null,
              mobile_phone: '5550002222',
              created_at: '2025-01-13 10:08:16',
              unsubscribed_sms_at: null,
            },
          ],
        },
      });
      expect(wrapper.find('[data-testid="dropdown-phone"]').text()).toContain(
        'Unvalidated number'
      );
      expect(wrapper.find('[data-testid="dropdown-sms-opt"]').text().trim()).toBe(
        '-'
      );
    });

    it('shows dash for phone when neither number exists', () => {
      wrapper = mount(SearchResults, {
        propsData: {
          includeContactMobilePhone: true,
          query: 'x',
          loading: false,
          threads: createBaseThreads(),
          contacts: [
            {
              id: 1,
              uuid: 'u1',
              fullname: 'A B',
              brandbot_phone: null,
              mobile_phone: null,
              created_at: '2025-01-13 10:08:16',
              unsubscribed_sms_at: null,
            },
          ],
        },
      });
      expect(wrapper.find('[data-testid="dropdown-phone"]').text().trim()).toBe(
        '-'
      );
      expect(wrapper.find('[data-testid="dropdown-sms-opt"]').text()).toContain(
        'Opted Out'
      );
    });
  });
});
