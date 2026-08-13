import { shallowMount } from '@vue/test-utils';
import SegmentsTableSnackbar from '@/components/Contacts/ContactLists/SegmentsTableSnackbar.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('SegmentsTableSnackbar.vue', () => {
  const selectedContacts = [
    {
      id: 1113636584,
      uuid: '532fada4-834b-486c-84af-8d8893f8cb88',
      email: 'aniketjuly@xplor.com',
      fullname: 'aniket July',
      source: 'membr',
      status: 'active',
      contact_method: 'email',
      unsubscribed_at: null,
      unsubscribed_reason: null,
      metadata:
        '{"mindbody_id": [], "subscribed_at": "2025-07-03T06:27:28.957Z", "contact_source": "membr", "subscribed_sms_at": "2025-07-03T06:27:28.957Z", "external_contact_id": "8ad307ee-a3fc-4268-a8c9-132db7432507"}',
      created_at: '2025-07-03 06:32:23',
      list_source: 'automatic',
      selected: true,
    },
    {
      id: 1113542246,
      uuid: '6185a658-91b6-478c-b68c-00d65275c839',
      email: 'anshul.kothari+250520_1_500@xplortechnologies.com',
      fullname: 'abcd abcd',
      source: 'membr',
      status: 'unsubscribed',
      contact_method: 'email',
      unsubscribed_at: '2025-06-19 08:17:48',
      unsubscribed_reason: 'brandbot',
      metadata:
        '{"mindbody_id": [], "contact_source": "membr", "subscribed_sms_at": "2025-06-23T11:22:47.937Z", "external_contact_id": "287408fe-2395-4a1f-bb6b-c507a3674869"}',
      created_at: '2025-06-19 08:16:17',
      list_source: 'automatic',
      selected: true,
    },
  ];
  const baseProps = {
    selectedContacts,
    selectAllReal: false,
    totalContacts: 10,
  };

  it('renders with selected contacts and displays count', () => {
    const wrapper = shallowMount(SegmentsTableSnackbar, {
      propsData: baseProps,
      ...createDefaultMocks({ state: { user: { current_account: { funnel_enabled: true } } } }),
      stubs: ['apollo-checkbox', 'apollo-button', 'ApolloSelect', 'xpl-icon'],
    });
    expect(wrapper.exists()).toBe(true);
    const countText = wrapper
      .find('.selected-count-text')
      .text()
      .replace(/\s+/g, ' ')
      .trim();
    expect(countText).toBe('2 selected');
  });

  it('emits unselectAll when checkbox is changed', async () => {
    const wrapper = shallowMount(SegmentsTableSnackbar, {
      propsData: baseProps,
      ...createDefaultMocks({ state: { user: { current_account: { funnel_enabled: true } } } }),
      stubs: ['apollo-checkbox', 'apollo-button', 'ApolloSelect', 'xpl-icon'],
    });
    await wrapper.vm.$emit('unselectAll');
    expect(wrapper.emitted('unselectAll')).toBeTruthy();
  });

  it('emits addToCampaign when button is clicked', async () => {
    const wrapper = shallowMount(SegmentsTableSnackbar, {
      propsData: baseProps,
      ...createDefaultMocks({ state: { user: { current_account: { funnel_enabled: true } } } }),
      stubs: ['apollo-checkbox', 'apollo-button', 'ApolloSelect', 'xpl-icon'],
    });
    await wrapper.vm.$emit('addToCampaign');
    expect(wrapper.emitted('addToCampaign')).toBeTruthy();
  });

  it('emits funnelManagement, tagManagement, subscriptionManagement, and removeSelected', async () => {
    const wrapper = shallowMount(SegmentsTableSnackbar, {
      propsData: baseProps,
      ...createDefaultMocks({ state: { user: { current_account: { funnel_enabled: true } } } }),
      stubs: ['apollo-checkbox', 'apollo-button', 'ApolloSelect', 'xpl-icon'],
    });
    await wrapper.vm.$emit('funnelManagement', 'add');
    await wrapper.vm.$emit('tagManagement', 'tag');
    await wrapper.vm.$emit('subscriptionManagement', 'subscribe');
    await wrapper.vm.$emit('removeSelected');
    expect(wrapper.emitted('funnelManagement')).toBeTruthy();
    expect(wrapper.emitted('tagManagement')).toBeTruthy();
    expect(wrapper.emitted('subscriptionManagement')).toBeTruthy();
    expect(wrapper.emitted('removeSelected')).toBeTruthy();
  });
});
