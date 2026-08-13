import { h } from 'vue';
import { mount, shallowMount } from '@vue/test-utils';
import Form from '@/components/Forms/Form.vue';
import flushPromises from 'flush-promises';
import FormTabsContent from '@/components/Forms/FormTabsContent.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloTooltip from '@/components/lib/ApolloTooltip.vue';
import EventBus from '@/event-bus';
import { HOSTED_WAIVER_SYNC_STATUS_EVENT } from '@/utils/hostedWaiverSyncStatus';
import * as formsApi from '@/api/forms.api';
import forms from 'tests/mock-data/forms';
import { createDefaultMocks, findWrapperMatching } from 'tests/test-helpers';
import { nextTick } from 'vue';
jest.mock('@/store', () => ({
  getters: {
    featureFlags: {
      archiveWaiver: false,
      enableWaiverEmbed: false,
      enableHomeLocationsSelector: false,
    },
    isHQ: true,
    currentUserActiveVendor: 'marianatek',
  },
  state: {
    user: {
      is_hq_admin: false,
      is_super: false,
    },
  },
}));

const mockStoreData = require('@/store');

/** VTU v2: WrapperArray has no `.wrappers`; iterate with length + at(i) */
function wrapperArraySomeText(wrapperArray, matchText) {
  for (let i = 0; i < wrapperArray.length; i++) {
    if (wrapperArray.at(i).text().trim() === matchText) {
      return true;
    }
  }
  return false;
}

describe('Form.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks(
      {
        getters: {
          currentUserActiveVendor: 'marianatek',
        },
      },
      {
        $route: {
          path: '/forms',
          query: { tab: 'create' },
          params: {},
        },
      }
    );
    // VTU v2: RouterLink stub must render slot for "Go Back" to appear
    mocksOpts.global = {
      ...mocksOpts.global,
      stubs: {
        RouterLink: {
          template: '<a><slot /></a>',
          props: ['to'],
        },
      },
    };
  });

  // eslint-disable-next-line no-import-assign
  formsApi.getForm = jest.fn().mockImplementation(() =>
    Promise.resolve({
      form: {
        id: 42,
        uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
        legacy: false,
        waiver: false,
        access: 'STANDARD',
        account_id: 3494,
        account_uuid: 'bf02f85b-84d8-4a33-ae29-8414846aee36',
        name: 'mockForm',
        email: null,
        fields:
          '[{"order":1,"id":"first_name","label":"First Name","include":false,"type":"text","required":true,"index":0},{"order":2,"id":"last_name","label":"Last Name","include":true,"type":"text","required":true,"index":1},{"order":3,"id":"email","label":"Email Address","include":true,"type":"email","required":true,"index":2},{"order":4,"id":"phone","label":"Phone Number","include":true,"type":"tel","required":true,"index":3},{"order":5,"id":"password","label":"Password","include":false,"type":"password","required":false,"index":4},{"order":6,"id":"address_1","label":"Address 1","include":true,"type":"text","required":false,"index":5},{"order":7,"id":"address_2","label":"Address 2","include":false,"type":"text","required":false,"index":6},{"order":8,"id":"city","label":"City","include":true,"type":"text","required":false,"index":7},{"order":9,"id":"state","label":"State","include":true,"type":"text","required":false,"index":8},{"order":10,"id":"zipcode","label":"Zipcode \\/ Postal Code","include":true,"type":"text","required":false,"index":9},{"order":11,"id":"country","label":"Country","include":true,"type":"dropdown","required":false,"index":10},{"order":12,"id":"birthday","label":"Birthday","include":false,"type":"birthday","required":false,"index":11},{"order":13,"id":"emg_email","label":"Emergency Contact Email","include":false,"type":"email","required":false,"index":12},{"order":14,"id":"emg_name","label":"Emergency Contact Name","include":false,"type":"text","required":false,"index":13},{"order":15,"id":"emg_phone","label":"Emergency Contact Phone","include":false,"type":"tel","required":false,"index":14},{"order":16,"id":"emg_relationship","label":"Emergency Contact Relationship","include":false,"type":"text","required":false,"index":15},{"order":17,"id":"referral_source","label":"Referral Source","include":false,"type":"text","required":false,"index":16},{"order":18,"id":"home_location","label":"Home Location","include":false,"type":"dropdown","required":false,"options":[],"index":17},{"order":27,"id":"custom_select-multiple-options","type":"multi","label":"Select multiple options","required":false,"include":true,"options":[{"label":"Option 1"},{"label":"Option 2"},{"label":"Option 3"}],"index":18},{"order":28,"id":"custom_choose-one","type":"dropdown","label":"Choose one ","required":false,"include":true,"options":[{"label":"Delhi"},{"label":"Pune"},{"label":"New York"}],"index":19},{"order":1000,"id":"opt_in_email","label":"Email Marketing Consent Checkbox","group":"optin","include":false,"type":"checkbox","required":false,"options":[{"label":"By selecting this option, you agree to receive marketing communications via email"}],"index":20},{"order":1001,"id":"opt_in_sms","label":"Text Marketing Consent Checkbox","group":"optin","include":false,"type":"checkbox","required":false,"options":[{"label":"By selecting this option, you agree to receive marketing communications via sms"}],"index":21},{"order":1002,"id":"mt_opt_in_sms","label":"SMS Notifications","include":false,"type":"multi","required":false,"options":[{"label":"By selecting this option, you agree to receive marketing communications via sms"}],"index":22},{"order":1003,"id":"mt_opt_in_email","label":"Email Notifications","include":false,"type":"multi","required":false,"options":[{"label":"By selecting this option, you agree to receive marketing communications via email"}],"index":23},{"order":1004,"id":"mt_terms_and_service","label":"Terms and Conditions","options":[{"label":"I agree to electronically signing the Terms of Service and Privacy Policy.","value":1,"terms_of_service_url":"","privacy_policy_url":""}],"include":false,"type":"multi","required":false,"index":24},{"order":1111,"id":"utm_campaign","label":"UTM Campaign","include":true,"type":"text","required":false,"index":25,"options":[{"url":""}]},{"order":1112,"id":"utm_medium","label":"UTM Medium","include":true,"type":"text","required":false,"index":26,"options":[{"url":""}]},{"order":1113,"id":"utm_source","label":"UTM Source","include":true,"type":"text","required":false,"index":27,"options":[{"url":""}]}]',
        settings:
          '{"subdomain":"lp-mt-hq","referral_types":[],"vanity":"zfg-c1u1XT","template":{"key-logo":"https:\\/\\/assets.brandbot.com\\/accounts\\/3494\\/0bcf039c-348f-442c-9b67-80bb0abb832b.svg","key-logo-width":"200","key-page-color":"#BF2A2A","key-page-header-color":"#FFFFFF","btn_color":"#35baff","btn_text":"Submit","id":1},"redirect":{"active":false,"message":"You have successfully completed your form!","url":""},"sync":{"vendor":"marianatek","active":false,"fields":["first_name","last_name","phone","address","emg_contact","referral_source"]},"notification":{"email":"","active":false},"marketing":{"pixel":""},"liability_waiver":"","signature":false,"fields":[{"order":1,"id":"first_name","label":"First Name","include":false,"type":"text","required":true,"index":0},{"order":2,"id":"last_name","label":"Last Name","include":true,"type":"text","required":true,"index":1},{"order":3,"id":"email","label":"Email Address","include":true,"type":"email","required":true,"index":2},{"order":4,"id":"phone","label":"Phone Number","include":true,"type":"tel","required":true,"index":3},{"order":5,"id":"password","label":"Password","include":false,"type":"password","required":false,"index":4},{"order":6,"id":"address_1","label":"Address 1","include":true,"type":"text","required":false,"index":5},{"order":7,"id":"address_2","label":"Address 2","include":false,"type":"text","required":false,"index":6},{"order":8,"id":"city","label":"City","include":true,"type":"text","required":false,"index":7},{"order":9,"id":"state","label":"State","include":true,"type":"text","required":false,"index":8},{"order":10,"id":"zipcode","label":"Zipcode \\/ Postal Code","include":true,"type":"text","required":false,"index":9},{"order":11,"id":"country","label":"Country","include":true,"type":"dropdown","required":false,"index":10},{"order":12,"id":"birthday","label":"Birthday","include":false,"type":"birthday","required":false,"index":11},{"order":13,"id":"emg_email","label":"Emergency Contact Email","include":false,"type":"email","required":false,"index":12},{"order":14,"id":"emg_name","label":"Emergency Contact Name","include":false,"type":"text","required":false,"index":13},{"order":15,"id":"emg_phone","label":"Emergency Contact Phone","include":false,"type":"tel","required":false,"index":14},{"order":16,"id":"emg_relationship","label":"Emergency Contact Relationship","include":false,"type":"text","required":false,"index":15},{"order":17,"id":"referral_source","label":"Referral Source","include":false,"type":"text","required":false,"index":16},{"order":18,"id":"home_location","label":"Home Location","include":false,"type":"dropdown","required":false,"options":[],"index":17},{"order":27,"id":"custom_select-multiple-options","type":"multi","label":"Select multiple options","required":false,"include":true,"options":[{"label":"Option 1"},{"label":"Option 2"},{"label":"Option 3"}],"index":18},{"order":28,"id":"custom_choose-one","type":"dropdown","label":"Choose one ","required":false,"include":true,"options":[{"label":"Delhi"},{"label":"Pune"},{"label":"New York"}],"index":19},{"order":1000,"id":"opt_in_email","label":"Email Marketing Consent Checkbox","group":"optin","include":false,"type":"checkbox","required":false,"options":[{"label":"By selecting this option, you agree to receive marketing communications via email"}],"index":20},{"order":1001,"id":"opt_in_sms","label":"Text Marketing Consent Checkbox","group":"optin","include":false,"type":"checkbox","required":false,"options":[{"label":"By selecting this option, you agree to receive marketing communications via sms"}],"index":21},{"order":1002,"id":"mt_opt_in_sms","label":"SMS Notifications","include":false,"type":"multi","required":false,"options":[{"label":"By selecting this option, you agree to receive marketing communications via sms"}],"index":22},{"order":1003,"id":"mt_opt_in_email","label":"Email Notifications","include":false,"type":"multi","required":false,"options":[{"label":"By selecting this option, you agree to receive marketing communications via email"}],"index":23},{"order":1004,"id":"mt_terms_and_service","label":"Terms and Conditions","options":[{"label":"I agree to electronically signing the Terms of Service and Privacy Policy.","value":1,"terms_of_service_url":"","privacy_policy_url":""}],"include":false,"type":"multi","required":false,"index":24},{"order":1111,"id":"utm_campaign","label":"UTM Campaign","include":true,"type":"text","required":false,"index":25,"options":[{"url":""}]},{"order":1112,"id":"utm_medium","label":"UTM Medium","include":true,"type":"text","required":false,"index":26,"options":[{"url":""}]},{"order":1113,"id":"utm_source","label":"UTM Source","include":true,"type":"text","required":false,"index":27,"options":[{"url":""}]}]}',
        published: false,
        created_at: '2024-06-19T09:36:10.284Z',
        updated_at: '2024-11-21T08:57:06.176Z',
        deleted_at: null,
        parent_form_id: null,
        subdomain: 'brandbot_dev',
      },
    })
  );

  const formProps = {
    uuid: 'f19d4735-03b9-470d-bc94-577881aa9cd9',
  };

  afterEach(() => jest.clearAllMocks());

  it('Renders properly from default state', async () => {
    const wrapper = mount(Form, {
      ...mocksOpts,
      propsData: formProps,
    });
    await flushPromises();

    expect(wrapper.find('[data-test-back-link]').text()).toBe('Go Back');
    expect(wrapper.find('[data-test-options-button]').text()).toBe('Options');

    expect(wrapper.find('[data-test-delete-form-dropdown-item]').text()).toBe(
      'Delete'
    );
    expect(wrapper.find('[data-test-publish-button]').text()).toBe('Publish');
    expect(wrapper.find('[data-testid="create"]').text()).toBe('Create');
    expect(wrapper.find('[data-testid="page design"]').text()).toBe(
      'Page Design'
    );
    expect(wrapper.find('[data-testid="embed"]').text()).toBe('Embed');
    expect(wrapper.find('[data-testid="insights"]').text()).toBe('Insights');
    expect(wrapper.find('[data-testid="marketing tracking"]').text()).toBe(
      'Marketing Tracking'
    );
    expect(wrapper.find('[data-testid="advanced options"]').text()).toBe(
      'Advanced Options'
    );

    await wrapper.find('[data-test-name-container]').trigger('mouseover');
    // Test save button
    const nextButton = wrapper.find('[data-test-edit-icon]');
    await nextButton.trigger('click');
    expect(wrapper.find('[data-test-name-input]').text()).toBe(`mockForm`);
    expect(wrapper.find('[data-test-edit-icon]').exists()).toBe(false);
  });

  it('displays HQ merge tag when user is HQ', async () => {
    const wrapper = mount(Form, {
      ...mocksOpts,
      propsData: formProps,
    });
    await flushPromises();
    const mergeTag = wrapper.find('[data-test-merge-tag]');
    expect(mergeTag.exists()).toBeTruthy();
    expect(mergeTag.text()).toContain('Merge Tag: HQ - mockForm');
  });

  it('displays custom merge tag when user is not HQ', async () => {
    mocksOpts.mocks.$store.getters.isHQ = false;

    // eslint-disable-next-line no-import-assign
    formsApi.getForm = jest.fn().mockImplementation(() =>
      Promise.resolve({
        form: {
          id: 1,
          uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
          name: 'mockForm',
          waiver: false,
          published: false,
          access: 'STANDARD',
          settings: {
            subdomain: 'test',
            vanity: 'test',
            merge_tag: {
              label: 'CustomMergeTag',
              identifier: 'custom_merge_tag',
            },
          },
          fields: [],
        },
      })
    );

    const wrapper = mount(Form, {
      ...mocksOpts,
      propsData: formProps,
    });
    await flushPromises();
    const mergeTag = wrapper.find('[data-test-merge-tag]');
    expect(mergeTag.exists()).toBeTruthy();

    expect(mergeTag.text()).toContain('Merge Tag: CustomMergeTag');
  });

  it('renders all tabs correctly', async () => {
    mocksOpts.mocks.$route.query.tab = 'create';

    const wrapper = mount(Form, {
      ...mocksOpts,
      propsData: formProps,
    });

    const tabs = [
      'Create',
      'Advanced Options',
      'Page Design',
      'Embed',
      'Insights',
      'Marketing Tracking',
    ];

    await nextTick(); // Wait for the DOM updates

    const tabElements = wrapper.findAll('.link');

    expect(tabElements).toHaveLength(tabs.length + 1); // +1 for HQ_SYNC_MANAGER if isHQ is true
    tabs.forEach((tab) => {
      expect(wrapper.html()).toContain(tab);
    });
  });

  it('updates activeTab and query when clicking a tab', async () => {
    mocksOpts.mocks.$route.query.tab = 'design';

    const wrapper = mount(Form, {
      ...mocksOpts,
      propsData: formProps,
    });
    await nextTick();
    const newTab = wrapper.find('[data-testid="page design"]');
    expect(newTab.exists()).toBe(true);
    expect(newTab.text()).toBe('Page Design');
    await newTab.trigger('click');
    await nextTick();

    // Check if the query in the route is updated correctly
    expect(wrapper.vm.$route.query.tab).toBe('design');

    // Verify that the clicked tab has the active class
    const activeTab = wrapper.find('.link.active');
    expect(activeTab.exists()).toBe(true);
    expect(activeTab.text()).toBe('Page Design');
  });

  it('renders HQ Sync Manager tab if store.getters.isHQ is true', async () => {
    mocksOpts.mocks.$route.query.tab = 'hq_sync_manager';

    const wrapper = mount(Form, {
      ...mocksOpts,
      slots: {
        default: (slotProps) => slotProps.activeTab,
      },
    });
    await flushPromises();

    // Find the HQ Sync Manager tab
    const hqTab = wrapper.find('[data-test-hq-sync-tab]');
    expect(hqTab.exists()).toBe(true);
    await hqTab.trigger('click');
    const activeTab = wrapper.find('.link.active');
    expect(activeTab.exists()).toBe(true);
    expect(activeTab.text()).toBe('Access Management');
    expect(wrapper.find('.bb-main').text()).toBe('Access Management');
  });

  it('Renders properly the design tab', async () => {
    mocksOpts.mocks.$route.query.tab = 'design';

    const wrapper = shallowMount(Form, {
      ...mocksOpts,
      slots: {
        default: (props) =>
          h(FormTabsContent, {
            form: props.form,
            activeTab: props.activeTab,
            utmFields: props.utmFields,
          }),
      },
    });
    await flushPromises();
    expect(wrapper.findComponent(FormTabsContent).exists()).toBe(true);
    expect(wrapper.text()).toContain('Page Design');
  });

  it('Renders properly the embed tab', async () => {
    mocksOpts.mocks.$route.query.tab = 'embed';

    const wrapper = shallowMount(Form, {
      ...mocksOpts,
      slots: {
        default: (props) =>
          h(FormTabsContent, {
            form: props.form,
            activeTab: props.activeTab,
            utmFields: props.utmFields,
          }),
      },
    });
    await flushPromises();
    expect(wrapper.findComponent(FormTabsContent).exists()).toBe(true);
    expect(wrapper.text()).toContain('Embed');
  });

  it('Renders properly the insight tab', async () => {
    mocksOpts.mocks.$route.query.tab = 'insights';

    formsApi.getForm.mockResolvedValueOnce({
      form: {
        id: 42,
        uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
        legacy: false,
        waiver: false,
        access: 'STANDARD',
        account_id: 3494,
        account_uuid: 'bf02f85b-84d8-4a33-ae29-8414846aee36',
        name: 'testing moon',
        email: null,
        fields: '[]',
        settings: '{}',
        published: false,
        created_at: '2024-06-19T09:36:10.284Z',
        updated_at: '2024-11-21T08:57:06.176Z',
        deleted_at: null,
        parent_form_id: null,
        subdomain: 'brandbot_dev',
      },
    });

    const wrapper = shallowMount(Form, {
      ...mocksOpts,
      slots: {
        default: (props) =>
          h(FormTabsContent, {
            form: props.form,
            activeTab: props.activeTab,
            utmFields: props.utmFields,
          }),
      },
    });
    await flushPromises();
    await wrapper.vm.$nextTick();
    expect(wrapper.findComponent(FormTabsContent).exists()).toBe(true);
    expect(wrapper.text()).toContain('Insights');
  });

  it('Renders properly the marketing tab', async () => {
    mocksOpts.mocks.$route.query.tab = 'mkting';

    const wrapper = shallowMount(Form, {
      ...mocksOpts,
      slots: {
        default: (props) =>
          h(FormTabsContent, {
            form: props.form,
            activeTab: props.activeTab,
            utmFields: props.utmFields,
          }),
      },
    });
    await flushPromises();
    expect(wrapper.findComponent(FormTabsContent).exists()).toBe(true);
    expect(wrapper.text()).toContain('Marketing Tracking');
  });

  it('Renders properly the form advanced tab', async () => {
    const wrapper = shallowMount(Form, {
      ...mocksOpts,
      slots: {
        default: (props) => props.activeTab,
      },
      propsData: formProps,
    });
    await flushPromises();
    const advancedMtTab = wrapper.find('[data-testid="advanced options"]');
    await advancedMtTab.trigger('click');
    expect(wrapper.find('#main-form-container').text()).toBe(
      'Advanced Options'
    );
  });

  it('Clicking the tabs passes correct active tab info to the slot', async () => {
    const formProps = {
      uuid: 'f19d4735-03b9-470d-bc94-577881aa9cd9',
    };

    const wrapper = mount(Form, {
      ...mocksOpts,
      slots: {
        default: (props) => props.activeTab,
      },
      propsData: formProps,
    });
    await flushPromises();
    expect(wrapper.find('.bb-main').text()).toBe('Create');
    await wrapper.findAll('.link').at(1).trigger('click');
    expect(wrapper.find('.bb-main').text()).toBe('Advanced Options');
  });

  it('Correctly shows form access indicator for HQ synced waivers / forms', async () => {
    // eslint-disable-next-line no-import-assign
    formsApi.getForm = jest
      .fn()
      .mockImplementation(() =>
        Promise.resolve({ form: forms.hq_synced_child })
      );

    const wrapper = mount(Form, {
      ...mocksOpts,
      propsData: {
        uuid: 'anyuuid',
        isWaiver: true,
      },
    });
    await flushPromises();
    const accessTagWaiver = wrapper.find('.form-access-indicator');
    expect(accessTagWaiver.text()).toBe('HQ waiver - View Only');
  });

  it('displays action buttons immediately without page refresh for both published and unpublished forms', async () => {
    // Test published form
    // eslint-disable-next-line no-import-assign
    formsApi.getForm = jest.fn().mockImplementation(() =>
      Promise.resolve({
        form: {
          id: 42,
          uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
          name: 'Test Form',
          published: true,
          access: 'STANDARD',
          settings: { subdomain: 'test', vanity: 'test' },
          fields: [],
        },
      })
    );

    const publishedWrapper = mount(Form, {
      ...mocksOpts,
      propsData: formProps,
    });

    await flushPromises();

    // Published form should show "View Hosted Form" and "Options" buttons
    expect(
      publishedWrapper.find('[data-test-view-hosted-form-button]').exists()
    ).toBe(true);
    expect(publishedWrapper.find('[data-test-options-button]').exists()).toBe(
      true
    );
    expect(publishedWrapper.find('[data-test-publish-button]').exists()).toBe(
      false
    );

    publishedWrapper.unmount();

    // Test unpublished form
    // eslint-disable-next-line no-import-assign
    formsApi.getForm = jest.fn().mockImplementation(() =>
      Promise.resolve({
        form: {
          id: 43,
          uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f98',
          name: 'Unpublished Form',
          published: false,
          access: 'STANDARD',
          settings: { subdomain: 'test', vanity: 'test' },
          fields: [],
        },
      })
    );

    const unpublishedWrapper = mount(Form, {
      ...mocksOpts,
      propsData: formProps,
    });

    await flushPromises();

    // Unpublished form should show "Publish" and "Options" buttons but not "View Hosted Form"
    expect(unpublishedWrapper.find('[data-test-publish-button]').exists()).toBe(
      true
    );
    expect(unpublishedWrapper.find('[data-test-options-button]').exists()).toBe(
      true
    );
    expect(
      unpublishedWrapper.find('[data-test-view-hosted-form-button]').exists()
    ).toBe(false);

    // Verify all buttons are enabled and functional
    expect(
      unpublishedWrapper
        .find('[data-test-publish-button]')
        .attributes('disabled')
    ).toBeUndefined();
    expect(
      unpublishedWrapper
        .find('[data-test-options-button]')
        .attributes('disabled')
    ).toBeUndefined();

    unpublishedWrapper.unmount();
  });

  describe('View Hosted waiver blocking for HQ MT accounts', () => {
    const hqMtFormPayload = {
      id: 42,
      uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
      name: 'HQ MT Waiver',
      published: true,
      waiver: true,
      access: 'STANDARD',
      parent_form_id: null,
      has_synced_children: false,
      settings: {
        subdomain: 'test',
        vanity: 'test',
        sync: { active: true, vendor: 'marianatek' },
      },
      fields: [],
    };

    beforeEach(() => {
      mockStoreData.getters.featureFlags.enableHomeLocationsSelector = false;
      mockStoreData.getters.isHQ = true;
    });

    it('disables View Hosted with tooltip when flag is on and there are no synced children', async () => {
      mockStoreData.getters.featureFlags.enableHomeLocationsSelector = true;
      formsApi.getForm = jest.fn().mockResolvedValue({
        form: hqMtFormPayload,
      });

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: { ...formProps, isWaiver: true },
      });

      await flushPromises();

      expect(
        wrapper.find('[data-test-view-hosted-form-tooltip]').exists()
      ).toBe(true);
      const hostedButton = findWrapperMatching(
        wrapper.findAllComponents(ApolloButton),
        (component) =>
          component.attributes('data-test-view-hosted-form-button') !==
          undefined
      );
      expect(hostedButton.props('disabled')).toBe(true);
      const hostedTooltip = findWrapperMatching(
        wrapper.findAllComponents(ApolloTooltip),
        (component) =>
          component.attributes('data-test-view-hosted-form-tooltip') !==
          undefined
      );
      expect(hostedTooltip.props('text')).toBe(
        'This waiver needs to have at least one synced child account.'
      );
    });

    it('does not disable View Hosted for HQ forms when flag is on', async () => {
      mockStoreData.getters.featureFlags.enableHomeLocationsSelector = true;
      formsApi.getForm = jest.fn().mockResolvedValue({
        form: {
          ...hqMtFormPayload,
          waiver: false,
        },
      });

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: formProps,
      });

      await flushPromises();

      expect(
        wrapper.find('[data-test-view-hosted-form-tooltip]').exists()
      ).toBe(false);
      const hostedButton = findWrapperMatching(
        wrapper.findAllComponents(ApolloButton),
        (component) =>
          component.attributes('data-test-view-hosted-form-button') !==
          undefined
      );
      expect(hostedButton.props('disabled')).toBeFalsy();
    });

    it('keeps View Hosted enabled when synced children exist', async () => {
      mockStoreData.getters.featureFlags.enableHomeLocationsSelector = true;
      formsApi.getForm = jest.fn().mockResolvedValue({
        form: {
          ...hqMtFormPayload,
          has_synced_children: true,
        },
      });

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: { ...formProps, isWaiver: true },
      });

      await flushPromises();

      expect(
        wrapper.find('[data-test-view-hosted-form-tooltip]').exists()
      ).toBe(false);
      const hostedButton = findWrapperMatching(
        wrapper.findAllComponents(ApolloButton),
        (component) =>
          component.attributes('data-test-view-hosted-form-button') !==
          undefined
      );
      expect(hostedButton.props('disabled')).toBeFalsy();
    });

    it('unblocks View Hosted after child sync without refetching the form', async () => {
      mockStoreData.getters.featureFlags.enableHomeLocationsSelector = true;
      formsApi.getForm = jest.fn().mockResolvedValue({
        form: hqMtFormPayload,
      });

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: { ...formProps, isWaiver: true },
      });

      await flushPromises();
      expect(formsApi.getForm).toHaveBeenCalledTimes(1);

      EventBus.$emit(HOSTED_WAIVER_SYNC_STATUS_EVENT, true);
      await nextTick();

      expect(formsApi.getForm).toHaveBeenCalledTimes(1);
      expect(
        wrapper.find('[data-test-view-hosted-form-tooltip]').exists()
      ).toBe(false);
      const hostedButton = findWrapperMatching(
        wrapper.findAllComponents(ApolloButton),
        (component) =>
          component.attributes('data-test-view-hosted-form-button') !==
          undefined
      );
      expect(hostedButton.props('disabled')).toBeFalsy();
    });

    it('ignores unblock event when View Hosted is already enabled', async () => {
      mockStoreData.getters.featureFlags.enableHomeLocationsSelector = true;
      formsApi.getForm = jest.fn().mockResolvedValue({
        form: {
          ...hqMtFormPayload,
          has_synced_children: true,
        },
      });

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: { ...formProps, isWaiver: true },
      });

      await flushPromises();

      EventBus.$emit(HOSTED_WAIVER_SYNC_STATUS_EVENT, true);
      await nextTick();

      expect(formsApi.getForm).toHaveBeenCalledTimes(1);
      expect(
        wrapper.find('[data-test-view-hosted-form-tooltip]').exists()
      ).toBe(false);
    });

    it('does not disable View Hosted when feature flag is off', async () => {
      mockStoreData.getters.featureFlags.enableHomeLocationsSelector = false;
      formsApi.getForm = jest.fn().mockResolvedValue({
        form: hqMtFormPayload,
      });

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: { ...formProps, isWaiver: true },
      });

      await flushPromises();

      expect(
        wrapper.find('[data-test-view-hosted-form-tooltip]').exists()
      ).toBe(false);
      const hostedButton = findWrapperMatching(
        wrapper.findAllComponents(ApolloButton),
        (component) =>
          component.attributes('data-test-view-hosted-form-button') !==
          undefined
      );
      expect(hostedButton.props('disabled')).toBeFalsy();
    });
  });

  describe('Copy merge tag to clipboard', () => {
    let clipboardWriteTextMock;

    beforeEach(() => {
      clipboardWriteTextMock = jest.fn(() => Promise.resolve());
      Object.assign(navigator, {
        clipboard: {
          writeText: clipboardWriteTextMock,
        },
      });
    });

    afterEach(() => {
      const store = require('@/store');
      store.getters.isHQ = true;
    });

    it('copies merge tag label to clipboard for non-HQ account', async () => {
      require('@/store').getters.isHQ = false;

      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Test Form',
            published: false,
            access: 'STANDARD',
            settings: {
              subdomain: 'test',
              vanity: 'test',
              merge_tag: {
                label: 'custom_merge_tag',
                identifier: 'merge_123',
              },
            },
            fields: [],
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: formProps,
      });

      await flushPromises();

      const copyButton = wrapper.find('.copy');
      expect(copyButton.exists()).toBe(true);

      await copyButton.trigger('click');
      await flushPromises();

      expect(clipboardWriteTextMock).toHaveBeenCalledWith('[%merge_123%]');
    });
  });

  describe('Archive Waiver functionality', () => {
    afterEach(() => {
      jest.clearAllMocks();
    });

    it('shows Archive option when canArchive conditions are met', async () => {
      const store = require('@/store');
      store.getters.featureFlags.archiveWaiver = true;
      store.getters.isHQ = true;
      store.state = {
        user: {
          is_hq_admin: false,
          is_super: false,
        },
      };

      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Test Waiver',
            waiver: true,
            published: false,
            access: 'STANDARD',
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: null,
          },
        })
      );

      mocksOpts.mocks.$route.query.tab = 'create';

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: {
          uuid: 'test-uuid',
          isWaiver: true,
        },
      });

      await flushPromises();

      const allDropdownItems = wrapper.findAll(
        '[data-test-delete-form-dropdown-item]'
      );

      expect(allDropdownItems.length).toBeGreaterThan(0);

      expect(wrapperArraySomeText(allDropdownItems, 'Archive')).toBe(true);
    });

    it('shows Archive option for a local waiver on a child account without an elevated role', async () => {
      const store = require('@/store');
      store.getters.featureFlags.archiveWaiver = true;
      store.getters.isHQ = false;
      store.state = { user: { is_hq_admin: false, is_super: false } };

      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Local Child Waiver',
            waiver: true,
            published: false,
            access: 'STANDARD',
            parent_form_id: null,
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: null,
          },
        })
      );

      mocksOpts.mocks.$route.query.tab = 'create';

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: { uuid: 'test-uuid', isWaiver: true },
      });

      await flushPromises();

      const allDropdownItems = wrapper.findAll(
        '[data-test-delete-form-dropdown-item]'
      );

      expect(wrapperArraySomeText(allDropdownItems, 'Archive')).toBe(true);
    });

    it('does not show Archive option for an HQ synced waiver when a child user lacks an elevated role', async () => {
      const store = require('@/store');
      store.getters.featureFlags.archiveWaiver = true;
      store.getters.isHQ = false;
      store.state = { user: { is_hq_admin: false, is_super: false } };

      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'HQ Synced Waiver',
            waiver: true,
            published: false,
            access: 'READ_ONLY',
            parent_form_id: 12345,
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: null,
          },
        })
      );

      mocksOpts.mocks.$route.query.tab = 'create';

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: { uuid: 'test-uuid', isWaiver: true },
      });

      await flushPromises();

      const allDropdownItems = wrapper.findAll(
        '[data-test-delete-form-dropdown-item]'
      );

      expect(wrapperArraySomeText(allDropdownItems, 'Archive')).toBe(false);
    });
  });

  describe('Unarchive waiver functionality', () => {
    it('shows Unarchive option when canUnarchive conditions are met', async () => {
      mockStoreData.getters.featureFlags.archiveWaiver = true;
      mockStoreData.getters.isHQ = true;
      mockStoreData.state.user.is_hq_admin = false;
      mockStoreData.state.user.is_super = false;
      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Test Waiver',
            waiver: true,
            published: false,
            access: 'STANDARD',
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: '2024-01-01T00:00:00Z',
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: {
          uuid: 'test-uuid',
          isWaiver: true,
        },
      });

      await flushPromises();
      await nextTick();
      await flushPromises();

      const allDropdownItems = wrapper.findAll(
        '[data-test-delete-form-dropdown-item]'
      );

      expect(allDropdownItems.length).toBeGreaterThan(0);

      expect(wrapperArraySomeText(allDropdownItems, 'Unarchive')).toBe(true);
    });

    it('does not show Unarchive option when waiver is not archived', async () => {
      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Test Waiver',
            waiver: true,
            published: false,
            access: 'STANDARD',
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: null,
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: {
          uuid: 'test-uuid',
          isWaiver: true,
        },
      });

      await flushPromises();

      const allDropdownItems = wrapper.findAll(
        '[data-test-delete-form-dropdown-item]'
      );

      expect(wrapperArraySomeText(allDropdownItems, 'Unarchive')).toBe(false);
    });

    it('does not show Unarchive option when archiveWaiver feature flag is disabled', async () => {
      mockStoreData.getters.featureFlags.archiveWaiver = false;
      mockStoreData.getters.isHQ = true;
      mockStoreData.state.user.is_hq_admin = false;
      mockStoreData.state.user.is_super = false;

      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Test Waiver',
            waiver: true,
            published: false,
            access: 'STANDARD',
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: '2024-01-01T00:00:00Z',
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: { uuid: 'test-uuid', isWaiver: true },
      });

      await flushPromises();

      const allDropdownItems = wrapper.findAll(
        '[data-test-delete-form-dropdown-item]'
      );

      expect(wrapperArraySomeText(allDropdownItems, 'Unarchive')).toBe(false);
    });

    it('shows Unarchive option for a local waiver on a child account without an elevated role', async () => {
      mockStoreData.getters.featureFlags.archiveWaiver = true;
      mockStoreData.getters.isHQ = false;
      mockStoreData.state.user.is_hq_admin = false;
      mockStoreData.state.user.is_super = false;

      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Test Waiver',
            waiver: true,
            published: false,
            access: 'STANDARD',
            parent_form_id: null,
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: '2024-01-01T00:00:00Z',
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: { uuid: 'test-uuid', isWaiver: true },
      });

      await flushPromises();

      const allDropdownItems = wrapper.findAll(
        '[data-test-delete-form-dropdown-item]'
      );

      expect(wrapperArraySomeText(allDropdownItems, 'Unarchive')).toBe(true);
    });

    it('does not show Unarchive option for an HQ synced waiver when a child user lacks an elevated role', async () => {
      mockStoreData.getters.featureFlags.archiveWaiver = true;
      mockStoreData.getters.isHQ = false;
      mockStoreData.state.user.is_hq_admin = false;
      mockStoreData.state.user.is_super = false;

      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'HQ Synced Waiver',
            waiver: true,
            published: false,
            access: 'STANDARD',
            parent_form_id: 12345,
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: '2024-01-01T00:00:00Z',
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: { uuid: 'test-uuid', isWaiver: true },
      });

      await flushPromises();

      const allDropdownItems = wrapper.findAll(
        '[data-test-delete-form-dropdown-item]'
      );

      const foundUnarchive =
        findWrapperMatching(
          allDropdownItems,
          (w) => w.text() === 'Unarchive'
        ) !== undefined;
      expect(foundUnarchive).toBe(false);
    });

    it('shows Unarchive option for an HQ synced waiver when the user is a super admin', async () => {
      mockStoreData.getters.featureFlags.archiveWaiver = true;
      mockStoreData.getters.isHQ = false;
      mockStoreData.state.user.is_hq_admin = false;
      mockStoreData.state.user.is_super = true;

      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'HQ Synced Waiver',
            waiver: true,
            published: false,
            access: 'STANDARD',
            parent_form_id: 12345,
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: '2024-01-01T00:00:00Z',
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: { uuid: 'test-uuid', isWaiver: true },
      });

      await flushPromises();

      const allDropdownItems = wrapper.findAll(
        '[data-test-delete-form-dropdown-item]'
      );

      expect(wrapperArraySomeText(allDropdownItems, 'Unarchive')).toBe(true);

      mockStoreData.state.user.is_super = false;
    });

    it('shows correct confirmation message for HQ users when unarchiving', async () => {
      const mockUnarchiveForm = jest
        .fn()
        .mockResolvedValue({ message: 'Waiver unarchived successfully' });
      // eslint-disable-next-line no-import-assign
      formsApi.unarchiveForm = mockUnarchiveForm;

      mockStoreData.getters.featureFlags.archiveWaiver = true;
      mockStoreData.getters.isHQ = true;
      mockStoreData.state.user.is_hq_admin = false;
      mockStoreData.state.user.is_super = false;

      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Test Waiver',
            waiver: true,
            published: false,
            access: 'STANDARD',
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: '2024-01-01T00:00:00Z',
          },
        })
      );

      const mockConfirm = jest.fn().mockResolvedValue(true);
      const confirmPlugin = {
        install(app) {
          app.config.globalProperties.$confirm = mockConfirm;
          app.config.globalProperties.$message = mocksOpts.mocks.$message;
          app.config.globalProperties.$router = mocksOpts.mocks.$router;
        },
      };
      const wrapper = mount(Form, {
        ...mocksOpts,
        global: {
          ...mocksOpts.global,
          plugins: [confirmPlugin],
        },
        propsData: {
          uuid: 'test-uuid',
          isWaiver: true,
        },
      });

      await flushPromises();

      await wrapper.vm.handleCommand('unarchive');
      expect(mockConfirm).toHaveBeenCalledWith(
        'This will unarchive this waiver and all synced child waivers,  and these child waivers will be unpublished Continue?',
        'Warning',
        {
          confirmButtonText: 'Continue',
          cancelButtonText: 'Cancel',
          type: 'warning',
        }
      );

      await flushPromises();

      expect(mockUnarchiveForm).toHaveBeenCalledWith(42);
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'Waiver unarchived successfully' },
      });

      expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith(
        '/apps/waivers'
      );
    });
  });

  describe('Archived Form functionality', () => {
    it('disables publish button when form is archived', async () => {
      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Archived Form',
            published: false,
            access: 'STANDARD',
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: '2024-11-22T09:09:11.680Z',
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: formProps,
      });

      await flushPromises();

      const publishButton = wrapper.find('[data-test-publish-button]');
      expect(publishButton.exists()).toBe(true);
      const publishComponent = findWrapperMatching(
        wrapper.findAllComponents(ApolloButton),
        (c) => c.attributes('data-test-publish-button') !== undefined
      );
      // Template uses :disabled="isLocked || form.deleted_at" — value can be the date string
      expect(publishComponent.props('disabled')).toBeTruthy();
    });

    it('hides edit name icon when form is archived', async () => {
      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Archived Form',
            published: false,
            access: 'STANDARD',
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: '2024-11-22T09:09:11.680Z',
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: formProps,
      });

      await flushPromises();
      await wrapper.find('[data-test-name-container]').trigger('mouseover');

      const editIcon = wrapper.find('[data-test-edit-icon]');
      expect(editIcon.exists()).toBe(false);
    });

    it('does not show Delete option for an archived HQ synced waiver a child user cannot unarchive', async () => {
      mockStoreData.getters.featureFlags.archiveWaiver = true;
      mockStoreData.getters.isHQ = false;
      mockStoreData.state.user.is_hq_admin = false;
      mockStoreData.state.user.is_super = false;

      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'HQ Synced Archived Waiver',
            waiver: true,
            published: false,
            access: 'READ_ONLY',
            parent_form_id: 12345,
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: '2024-11-22T09:09:11.680Z',
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: { uuid: 'test-uuid', isWaiver: true },
      });

      await flushPromises();

      const allDropdownItems = wrapper.findAll(
        '[data-test-delete-form-dropdown-item]'
      );

      expect(wrapperArraySomeText(allDropdownItems, 'Delete')).toBe(false);
      expect(wrapperArraySomeText(allDropdownItems, 'Unarchive')).toBe(false);
    });

    it('still shows Delete option for a form that is not archived', async () => {
      mockStoreData.getters.featureFlags.archiveWaiver = false;

      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Active Form',
            published: false,
            access: 'STANDARD',
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: null,
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: formProps,
      });

      await flushPromises();

      const allDropdownItems = wrapper.findAll(
        '[data-test-delete-form-dropdown-item]'
      );

      expect(wrapperArraySomeText(allDropdownItems, 'Delete')).toBe(true);
    });

    it('does not show Delete option for a non-deleted HQ synced waiver on a child account when archiveWaiver is on', async () => {
      mockStoreData.getters.featureFlags.archiveWaiver = true;
      mockStoreData.getters.isHQ = false;
      mockStoreData.state.user.is_hq_admin = false;
      mockStoreData.state.user.is_super = false;

      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'HQ Synced Waiver',
            waiver: true,
            published: false,
            access: 'READ_ONLY',
            parent_form_id: 12345,
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: null,
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: { uuid: 'test-uuid', isWaiver: true },
      });

      await flushPromises();

      const allDropdownItems = wrapper.findAll(
        '[data-test-delete-form-dropdown-item]'
      );

      expect(wrapperArraySomeText(allDropdownItems, 'Delete')).toBe(false);
    });

    it('shows Delete option for a non-deleted HQ synced waiver when archiveWaiver is off', async () => {
      mockStoreData.getters.featureFlags.archiveWaiver = false;
      mockStoreData.getters.isHQ = false;
      mockStoreData.state.user.is_hq_admin = false;
      mockStoreData.state.user.is_super = false;

      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'HQ Synced Waiver',
            waiver: true,
            published: false,
            access: 'READ_ONLY',
            parent_form_id: 12345,
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: null,
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: { uuid: 'test-uuid', isWaiver: true },
      });

      await flushPromises();

      const allDropdownItems = wrapper.findAll(
        '[data-test-delete-form-dropdown-item]'
      );

      expect(wrapperArraySomeText(allDropdownItems, 'Delete')).toBe(true);
    });

    it('disables the Options button when the dropdown has no available options', async () => {
      mockStoreData.getters.featureFlags.archiveWaiver = true;
      mockStoreData.getters.isHQ = false;
      mockStoreData.state.user.is_hq_admin = false;
      mockStoreData.state.user.is_super = false;

      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'HQ Synced Archived Waiver',
            waiver: true,
            published: false,
            access: 'READ_ONLY',
            parent_form_id: 12345,
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: '2024-11-22T09:09:11.680Z',
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: { uuid: 'test-uuid', isWaiver: true },
      });

      await flushPromises();

      expect(
        wrapper.findAll('[data-test-delete-form-dropdown-item]').length
      ).toBe(0);
      expect(
        wrapper.find('[data-test-unpublish-form-dropdown-item]').exists()
      ).toBe(false);

      const optionsButton = findWrapperMatching(
        wrapper.findAllComponents(ApolloButton),
        (c) => c.attributes('data-test-options-button') !== undefined
      );
      expect(optionsButton.props('disabled')).toBe(true);
    });

    it('keeps the Options button enabled when at least one option is available', async () => {
      mockStoreData.getters.featureFlags.archiveWaiver = false;

      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Active Form',
            published: false,
            access: 'STANDARD',
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: null,
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: formProps,
      });

      await flushPromises();

      const optionsButton = findWrapperMatching(
        wrapper.findAllComponents(ApolloButton),
        (c) => c.attributes('data-test-options-button') !== undefined
      );
      expect(optionsButton.props('disabled')).toBeFalsy();
    });
  });

  describe('Waiver Embed Tab Filtering', () => {
    beforeEach(() => {
      mockStoreData.getters.isHQ = false;
    });

    it('shows EMBED tab for HQ accounts when viewing waivers with feature flag enabled', async () => {
      mockStoreData.getters.isHQ = true;
      mockStoreData.getters.featureFlags.enableWaiverEmbed = true;
      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Test Waiver',
            waiver: true,
            access: 'STANDARD',
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: null,
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: {
          uuid: 'test-uuid',
          isWaiver: true,
        },
      });

      await flushPromises();
      await nextTick();

      const embedTab = wrapper.find('[data-testid="embed"]');
      expect(embedTab.exists()).toBe(true);
      expect(embedTab.text()).toBe('Embed');
    });

    it('hides EMBED tab for HQ accounts when viewing waivers with feature flag disabled', async () => {
      mockStoreData.getters.isHQ = true;
      mockStoreData.getters.featureFlags.enableWaiverEmbed = false;

      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Test Waiver',
            waiver: true,
            access: 'STANDARD',
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: null,
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: {
          uuid: 'test-uuid',
          isWaiver: true,
        },
      });

      await flushPromises();
      await nextTick();

      const embedTab = wrapper.find('[data-testid="embed"]');
      expect(embedTab.exists()).toBe(false);
    });

    it('shows EMBED tab for archived waivers', async () => {
      mockStoreData.getters.isHQ = false;
      mockStoreData.getters.featureFlags.enableWaiverEmbed = true;
      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Archived Waiver',
            waiver: true,
            access: 'STANDARD',
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: '2024-11-22T09:09:11.680Z',
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: {
          uuid: 'test-uuid',
          isWaiver: true,
        },
      });

      await flushPromises();
      await nextTick();

      const embedTab = wrapper.find('[data-testid="embed"]');
      expect(embedTab.exists()).toBe(true);
    });

    it('shows EMBED tab for child accounts when viewing active waivers', async () => {
      mockStoreData.getters.isHQ = false;
      mockStoreData.getters.featureFlags.enableWaiverEmbed = true;
      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Active Waiver',
            waiver: true,
            access: 'STANDARD',
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: null,
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: {
          uuid: 'test-uuid',
          isWaiver: true,
        },
      });

      await flushPromises();
      await nextTick();

      const embedTab = wrapper.find('[data-testid="embed"]');
      expect(embedTab.exists()).toBe(true);
      expect(embedTab.text()).toBe('Embed');
    });

    it('shows EMBED tab for forms (non-waivers) regardless of account type', async () => {
      // eslint-disable-next-line no-import-assign
      formsApi.getForm = jest.fn().mockImplementation(() =>
        Promise.resolve({
          form: {
            id: 42,
            uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
            name: 'Test Form',
            waiver: false,
            access: 'STANDARD',
            settings: { subdomain: 'test', vanity: 'test' },
            fields: [],
            deleted_at: null,
          },
        })
      );

      const wrapper = mount(Form, {
        ...mocksOpts,
        propsData: {
          uuid: 'test-uuid',
          isWaiver: false,
        },
      });

      await flushPromises();
      await nextTick();

      const embedTab = wrapper.find('[data-testid="embed"]');
      expect(embedTab.exists()).toBe(true);
      expect(embedTab.text()).toBe('Embed');
    });
  });
});
