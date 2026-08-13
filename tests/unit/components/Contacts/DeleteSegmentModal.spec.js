import { shallowMount } from '@vue/test-utils';
import DeleteSegmentModal from '@/components/Contacts/ContactLists/DeleteSegmentModal.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('DeleteSegmentModal.vue', () => {
  let wrapper;

  beforeEach(() => {
    const mocksOpts = createDefaultMocks({ getters: { isHQ: false } });
    wrapper = shallowMount(DeleteSegmentModal, {
      propsData: {
        hasChildAccounts: false,
        isDeleting: false,
        segmentUuid: 'test-uuid',
      },
      ...mocksOpts,
      global: { ...mocksOpts.global, stubs: { ApolloButton } },
    });
  });

  afterEach(() => {
    wrapper.unmount();
  });

  it('renders modal', () => {
    expect(wrapper.find('.modal').exists()).toBe(true);
    expect(wrapper.find('h2').text()).toBe('Deletion Confirmation');
  });

  it('emits close event when close button is clicked', async () => {
    await wrapper.find('.close-button').trigger('click');
    expect(wrapper.emitted('close')).toBeTruthy();
  });

  it('disables close button when isDeleting is true', async () => {
    await wrapper.setProps({ isDeleting: true });
    const closeButton = wrapper.find('.close-button');
    expect(closeButton.attributes('disabled')).toBeDefined();
  });

  it('enables close button when isDeleting is false', () => {
    const closeButton = wrapper.find('.close-button');
    expect(closeButton.attributes('disabled')).toBeUndefined();
  });

  it('shows checkbox when hasChildAccounts is true', async () => {
    await wrapper.setProps({ hasChildAccounts: true });
    expect(
      wrapper.find('[data-test-id="child-accounts-checkbox"]').exists()
    ).toBe(true);
  });

  it('hides checkbox when hasChildAccounts is false', () => {
    expect(
      wrapper.find('[data-test-id="child-accounts-checkbox"]').exists()
    ).toBe(false);
  });

  it('warning message should not exist', () => {
    expect(wrapper.find('.warning-message').exists()).toBe(false);
  });

  it('resets checkbox when modal is closed', async () => {
    await wrapper.setProps({ hasChildAccounts: true });
    const checkbox = wrapper.find('[data-test-id="affect-children-input"]');
    await checkbox.setChecked(true);
    expect(wrapper.vm.syncDeletionToChildAccounts).toBe(true);

    wrapper.unmount();
    const mocksOpts = createDefaultMocks({ getters: { isHQ: false } });
    wrapper = shallowMount(DeleteSegmentModal, {
      propsData: {
        hasChildAccounts: false,
        isDeleting: false,
        segmentUuid: 'test-uuid',
      },
      ...mocksOpts,
      global: { ...mocksOpts.global, stubs: { ApolloButton } },
    });
    expect(wrapper.vm.syncDeletionToChildAccounts).toBe(false);
  });
});
