import { shallowMount } from '@vue/test-utils';
import SubAccountsModal from '@/components/ScheduledItems/SubAccountsModal.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus');

describe('SubAccountsModal.vue', () => {
  const children = [
    { id: 1, name: 'Child Account One' },
    { id: 2, name: 'Child Account Two' },
  ];

  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'accounts/children': { children },
    });
    setupIntegrationsAuthAxiosPost({
      'scheduled-emails/link-children': { message: 'Children linked successfully' },
    });

    mocksOpts = createDefaultMocks();

    wrapper = shallowMount(SubAccountsModal, {
      propsData: { scheduledEmailId: 100 },
      ...mocksOpts,
      stubs: {
        ApolloFilterableSelect: {
          name: 'ApolloFilterableSelect',
          template: '<div class="apollo-filterable-select-stub" />',
          props: ['modelValue', 'choices', 'placeholder', 'valueKey', 'mode'],
        },
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
  });

  it('renders the modal with correct title', () => {
    expect(wrapper.find('.modal').exists()).toBe(true);
    expect(wrapper.text()).toContain('Choose Children Accounts');
  });

  it('displays "Add all children accounts" button (no typo)', () => {
    const button = wrapper.find('button.xpl-button--secondary');
    expect(button.exists()).toBe(true);
    expect(button.text()).toBe('Add all children accounts');
  });

  it('modal body is present so content can be contained and scrollable', () => {
    expect(wrapper.find('.modal-body').exists()).toBe(true);
  });

  it('clicking "Add all children accounts" selects all children', async () => {
    await flushPromises();
    expect(authAxios.get).toHaveBeenCalledWith('accounts/children');
    expect(wrapper.vm.selected_children).toEqual([]);

    const button = wrapper.find('button.xpl-button--secondary');
    await button.trigger('click');

    expect(wrapper.vm.selected_children).toEqual(children);
  });

  it('Save is disabled when no children selected', () => {
    expect(wrapper.vm.selected_children).toEqual([]);
    expect(wrapper.find('button.xpl-button--primary').element.disabled).toBe(
      true
    );
  });

  it('Save is enabled when children are selected', async () => {
    await flushPromises();
    wrapper.vm.selected_children = [children[0]];
    await nextTick();

    expect(
      wrapper.find('button.xpl-button--primary').attributes('disabled')
    ).toBeUndefined();
  });

  it('clicking Save calls scheduledEmailLinkChildren API with selected children', async () => {
    await flushPromises();
    wrapper.vm.selected_children = [children[0], children[1]];
    await nextTick();

    const saveButton = wrapper.find('button.xpl-button--primary');
    await saveButton.trigger('click');
    await flushPromises();

    // Verify API was called with correct payload
    expect(authAxios.post).toHaveBeenCalledWith(
      'scheduled-emails/link-children',
      expect.objectContaining({
        scheduled_email_id: 100,
        subaccount_ids: [1, 2],
      })
    );

    // Verify success message was shown
    expect(wrapper.vm.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Children linked successfully',
    });
  });
});
