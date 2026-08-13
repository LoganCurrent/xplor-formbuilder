import FormHqSyncManager from '@/components/Forms/Form/FormHqSyncManager.vue';
import HqSyncTable from '@/components/Forms/Form/HqSyncManager/HqSyncTable.vue';
import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { switchMembership } from '@/api';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
jest.mock('configcat-js', () => ({
  getClient: jest.fn(),
  PollingMode: {},
}));

jest.mock('@/api', () => ({
  HqSyncMgmt: {
    childAccounts: jest.fn().mockReturnValue(
      Promise.resolve({
        accounts: {
          per_page: '10',
          total: 17,
          current_page: 1,
          last_page: 2,
          next_page_url:
            'http://api.staging.brndbot.net/api/forms/781/access-management?page=2',
          data: [
            {
              account_id: 12149,
              account_uuid: '3ca69afc-d71f-4f45-9d3b-46ff73666b8b',
              account_name: 'Xplor Growth-Montreal',
              status: true,
              access: 'READ_ONLY',
              form_id: 783,
              form_uuid: '54951cad-91c5-4c46-ac98-dde7e1bb7018',
              form_name: 'PiyushHQ',
              created_at: '2024-11-22T09:08:30.029Z',
              updated_at: '2024-11-22T09:09:11.680Z',
              settings: {
                subdomain: 'xplor-growth-montreal',
                referral_types: [],
                vanity: 'piyush-hq-V2XuQe',
                template: {
                  'key-logo':
                    'https://assets.brandbot.com/accounts/3494/0bcf039c-348f-442c-9b67-80bb0abb832b.svg',
                  'key-logo-width': '200',
                  'key-page-color': '#BF2A2A',
                  'key-page-header-color': '#FFFFFF',
                  btn_color: '#35baff',
                  btn_text: 'Submit',
                  id: 1,
                },
                redirect: {
                  active: false,
                  message: 'You have successfully completed your form!',
                  url: '',
                },
                sync: {
                  vendor: 'marianatek',
                  active: false,
                  fields: [
                    'first_name',
                    'last_name',
                    'phone',
                    'address',
                    'emg_contact',
                    'referral_source',
                  ],
                  linked_waiver_id: null,
                },
                notification: {
                  email: '',
                  active: false,
                },
                marketing: {
                  pixel: '',
                },
                liability_waiver: '',
                signature: false,
              },
            },
            {
              account_id: 12150,
              account_uuid: 'c8a16aa3-145c-4792-8184-9066dddc3849',
              account_name: 'Xplor Growth-Capitol Hill',
              status: false,
              access: 'NO_ACCESS',
              form_id: null,
              form_uuid: null,
              form_name: null,
              created_at: null,
              updated_at: null,
              settings: null,
            },
          ],
        },
      })
    ),
  },
  switchMembership: jest.fn(),
}));

jest.mock('@/store', () => ({
  dispatch: jest.fn(() => Promise.resolve()),
}));

describe('HqSyncManager.vue', () => {
  const propsData = {
    hqForm: {
      id: 781,
      uuid: 'c1c7a26c-9384-4161-9652-0c03b2f65d11',
      legacy: false,
      waiver: false,
      access: 'STANDARD',
      account_id: 3494,
      account_uuid: 'bf02f85b-84d8-4a33-ae29-8414846aee36',
      name: 'PiyushHQ',
      email: null,
      fields:
        '[{"order":1,"id":"first_name","label":"First Name","include":true,"type":"text","required":true,"index":0},{"order":2,"id":"last_name","label":"Last Name","include":true,"type":"text","required":true,"index":1},{"order":3,"id":"email","label":"Email Address","include":true,"type":"email","required":true,"index":2},{"order":4,"id":"phone","label":"Phone Number","include":true,"type":"tel","required":true,"index":3},{"order":5,"id":"password","label":"Password","include":false,"type":"password","required":false,"index":4},{"order":6,"id":"address_1","label":"Address 1","include":false,"type":"text","required":false,"index":5},{"order":7,"id":"address_2","label":"Address 2","include":false,"type":"text","required":false,"index":6},{"order":8,"id":"city","label":"City","include":false,"type":"text","required":false,"index":7},{"order":9,"id":"state","label":"State","include":false,"type":"text","required":false,"index":8},{"order":10,"id":"zipcode","label":"Zipcode \\/ Postal Code","include":false,"type":"text","required":false,"index":9},{"order":11,"id":"country","label":"Country","include":false,"type":"dropdown","required":false,"index":10},{"order":12,"id":"birthday","label":"Birthday","include":false,"type":"birthday","required":false,"index":11},{"order":13,"id":"emg_email","label":"Emergency Contact Email","include":false,"type":"email","required":false,"index":12},{"order":14,"id":"emg_name","label":"Emergency Contact Name","include":false,"type":"text","required":false,"index":13},{"order":15,"id":"emg_phone","label":"Emergency Contact Phone","include":false,"type":"tel","required":false,"index":14},{"order":16,"id":"emg_relationship","label":"Emergency Contact Relationship","include":false,"type":"text","required":false,"index":15},{"order":17,"id":"referral_source","label":"Referral Source","include":false,"type":"text","required":false,"index":16},{"order":18,"id":"home_location","label":"Home Location","include":false,"type":"dropdown","required":false,"options":[],"index":17},{"order":1000,"id":"opt_in_email","label":"Email Marketing Consent Checkbox","group":"optin","include":false,"type":"checkbox","required":false,"options":[{"label":"By selecting this option, you agree to receive marketing communications via email"}],"index":18},{"order":1001,"id":"opt_in_sms","label":"Text Marketing Consent Checkbox","group":"optin","include":false,"type":"checkbox","required":false,"options":[{"label":"By selecting this option, you agree to receive marketing communications via sms"}],"index":19},{"order":1002,"id":"mt_opt_in_sms","label":"SMS Notifications","include":false,"type":"multi","required":false,"options":[{"label":"By selecting this option, you agree to receive marketing communications via sms"}],"index":20},{"order":1003,"id":"mt_opt_in_email","label":"Email Notifications","include":false,"type":"multi","required":false,"options":[{"label":"By selecting this option, you agree to receive marketing communications via email"}],"index":21},{"order":1004,"id":"mt_terms_and_service","label":"Terms and Conditions","options":[{"label":"I agree to electronically signing the Terms of Service and Privacy Policy.","value":1,"terms_of_service_url":"","privacy_policy_url":""}],"include":false,"type":"multi","required":false,"index":22},{"order":1111,"id":"utm_campaign","label":"UTM Campaign","include":true,"type":"text","required":false,"index":23,"options":[{"url":""}]},{"order":1112,"id":"utm_medium","label":"UTM Medium","include":true,"type":"text","required":false,"index":24,"options":[{"url":""}]},{"order":1113,"id":"utm_source","label":"UTM Source","include":true,"type":"text","required":false,"index":25,"options":[{"url":""}]}]',
      settings:
        '{"subdomain":"brandbot_dev","referral_types":[],"vanity":"piyushhq-2HbTsP","template":{"key-logo":"https:\\/\\/assets.brandbot.com\\/accounts\\/3494\\/0bcf039c-348f-442c-9b67-80bb0abb832b.svg","key-logo-width":"200","key-page-color":"#BF2A2A","key-page-header-color":"#FFFFFF","btn_color":"#35baff","btn_text":"Submit","id":1},"redirect":{"active":false,"message":"You have successfully completed your form!","url":""},"sync":{"vendor":"marianatek","active":false,"fields":["first_name","last_name","phone","address","emg_contact","referral_source"]},"notification":{"email":"","active":false},"marketing":{"pixel":""},"liability_waiver":"","signature":false,"fields":[{"order":1,"id":"first_name","label":"First Name","include":true,"type":"text","required":true,"index":0},{"order":2,"id":"last_name","label":"Last Name","include":true,"type":"text","required":true,"index":1},{"order":3,"id":"email","label":"Email Address","include":true,"type":"email","required":true,"index":2},{"order":4,"id":"phone","label":"Phone Number","include":true,"type":"tel","required":true,"index":3},{"order":5,"id":"password","label":"Password","include":false,"type":"password","required":false,"index":4},{"order":6,"id":"address_1","label":"Address 1","include":false,"type":"text","required":false,"index":5},{"order":7,"id":"address_2","label":"Address 2","include":false,"type":"text","required":false,"index":6},{"order":8,"id":"city","label":"City","include":false,"type":"text","required":false,"index":7},{"order":9,"id":"state","label":"State","include":false,"type":"text","required":false,"index":8},{"order":10,"id":"zipcode","label":"Zipcode \\/ Postal Code","include":false,"type":"text","required":false,"index":9},{"order":11,"id":"country","label":"Country","include":false,"type":"dropdown","required":false,"index":10},{"order":12,"id":"birthday","label":"Birthday","include":false,"type":"birthday","required":false,"index":11},{"order":13,"id":"emg_email","label":"Emergency Contact Email","include":false,"type":"email","required":false,"index":12},{"order":14,"id":"emg_name","label":"Emergency Contact Name","include":false,"type":"text","required":false,"index":13},{"order":15,"id":"emg_phone","label":"Emergency Contact Phone","include":false,"type":"tel","required":false,"index":14},{"order":16,"id":"emg_relationship","label":"Emergency Contact Relationship","include":false,"type":"text","required":false,"index":15},{"order":17,"id":"referral_source","label":"Referral Source","include":false,"type":"text","required":false,"index":16},{"order":18,"id":"home_location","label":"Home Location","include":false,"type":"dropdown","required":false,"options":[],"index":17},{"order":1000,"id":"opt_in_email","label":"Email Marketing Consent Checkbox","group":"optin","include":false,"type":"checkbox","required":false,"options":[{"label":"By selecting this option, you agree to receive marketing communications via email"}],"index":18},{"order":1001,"id":"opt_in_sms","label":"Text Marketing Consent Checkbox","group":"optin","include":false,"type":"checkbox","required":false,"options":[{"label":"By selecting this option, you agree to receive marketing communications via sms"}],"index":19},{"order":1002,"id":"mt_opt_in_sms","label":"SMS Notifications","include":false,"type":"multi","required":false,"options":[{"label":"By selecting this option, you agree to receive marketing communications via sms"}],"index":20},{"order":1003,"id":"mt_opt_in_email","label":"Email Notifications","include":false,"type":"multi","required":false,"options":[{"label":"By selecting this option, you agree to receive marketing communications via email"}],"index":21},{"order":1004,"id":"mt_terms_and_service","label":"Terms and Conditions","options":[{"label":"I agree to electronically signing the Terms of Service and Privacy Policy.","value":1,"terms_of_service_url":"","privacy_policy_url":""}],"include":false,"type":"multi","required":false,"index":22},{"order":1111,"id":"utm_campaign","label":"UTM Campaign","include":true,"type":"text","required":false,"index":23,"options":[{"url":""}]},{"order":1112,"id":"utm_medium","label":"UTM Medium","include":true,"type":"text","required":false,"index":24,"options":[{"url":""}]},{"order":1113,"id":"utm_source","label":"UTM Source","include":true,"type":"text","required":false,"index":25,"options":[{"url":""}]}]}',
      published: false,
      created_at: '2024-11-22T09:07:47.216Z',
      updated_at: '2024-11-22T09:08:09.169Z',
      deleted_at: null,
      parent_form_id: null,
      subdomain: 'brandbot_dev',
    },
  };

  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
    mocksOpts.mocks.$store.dispatch.mockResolvedValue();
  });

  afterEach(() => {
    jest.clearAllMocks();
    delete window.location;
    window.location = { href: '' };
  });

  it('Renders properly from default state', async () => {
    const wrapper = shallowMount(FormHqSyncManager, {
      propsData,
      ...mocksOpts,
    });

    expect(wrapper.exists()).toBeTruthy();
  });

  describe('Account Switching', () => {
    it('switches account when switch-account event is emitted', async () => {
      const accountId = 12149;
      const formUuid = '54951cad-91c5-4c46-ac98-dde7e1bb7018';

      switchMembership.mockResolvedValue({
        message: 'Successfully switched account',
        redirect_url: `/apps/forms/${formUuid}`,
      });

      const wrapper = shallowMount(FormHqSyncManager, {
        propsData,
        ...mocksOpts,
      });

      await flushPromises();

      // Find the HqSyncTable component and emit the event
      const hqSyncTable = wrapper.findComponent(HqSyncTable);
      hqSyncTable.vm.$emit('switch-account', { accountId, formUuid });

      await flushPromises();

      expect(switchMembership).toHaveBeenCalledWith({
        account_id: accountId,
        redirect_url: `/apps/forms/${formUuid}?tab=create`,
      });
      expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
        'refreshUser'
      );
    });

    it('handles waiver forms correctly', async () => {
      const waiverProps = {
        ...propsData,
        hqForm: {
          ...propsData.hqForm,
          waiver: true,
        },
      };

      const accountId = 12149;
      const formUuid = 'test-waiver-uuid';

      switchMembership.mockResolvedValue({
        message: 'Successfully switched account',
        redirect_url: `/apps/waivers/${formUuid}`,
      });

      const wrapper = shallowMount(FormHqSyncManager, {
        propsData: waiverProps,
        ...mocksOpts,
      });

      await flushPromises();

      const hqSyncTable = wrapper.findComponent(HqSyncTable);
      hqSyncTable.vm.$emit('switch-account', { accountId, formUuid });

      await flushPromises();

      expect(switchMembership).toHaveBeenCalledWith({
        account_id: accountId,
        redirect_url: `/apps/waivers/${formUuid}?tab=create`,
      });
    });

    it('handles errors when switching account fails', async () => {
      const accountId = 12149;
      const formUuid = 'test-form-uuid';
      const errorMessage = 'Failed to switch account';

      switchMembership.mockRejectedValue({
        message: errorMessage,
      });

      const wrapper = shallowMount(FormHqSyncManager, {
        propsData,
        ...mocksOpts,
      });

      await flushPromises();

      const hqSyncTable = wrapper.findComponent(HqSyncTable);
      hqSyncTable.vm.$emit('switch-account', { accountId, formUuid });

      await flushPromises();

      expect(switchMembership).toHaveBeenCalled();
    });
  });

  describe('Archived Waiver Display', () => {
    it('shows archived message when waiver is archived', async () => {
      const archivedDate = '2024-11-22T09:09:11.680Z';
      const archivedWaiverProps = {
        hqForm: {
          ...propsData.hqForm,
          waiver: true,
          deleted_at: archivedDate,
        },
      };

      const mockFilters = {
        humanDateTime: jest.fn(() => 'Nov 22nd 2024 at 9:09am'),
      };

      const wrapper = shallowMount(FormHqSyncManager, {
        propsData: archivedWaiverProps,
        ...createDefaultMocks({}, { $filters: mockFilters }),
      });

      await nextTick();

      const archivedWrapper = wrapper.find('.archived-wrapper');
      expect(archivedWrapper.exists()).toBe(true);

      const heading = archivedWrapper.find('h2');
      expect(heading.exists()).toBe(true);
      expect(heading.text()).toBe('This waiver has been archived.');

      const dateParagraph = archivedWrapper.find('p');
      expect(dateParagraph.exists()).toBe(true);
      expect(dateParagraph.text()).toContain('Archived on');
      expect(mockFilters.humanDateTime).toHaveBeenCalledWith(archivedDate);
      expect(dateParagraph.text()).toContain('Nov 22nd 2024 at 9:09am');
    });
  });
});
