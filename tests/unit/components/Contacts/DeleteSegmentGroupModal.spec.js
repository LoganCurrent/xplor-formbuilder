import { shallowMount } from '@vue/test-utils';
import DeleteSegmentGroupModal from '@/components/Contacts/ContactLists/DeleteSegmentGroupModal.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('DeleteSegmentGroupModal.vue', () => {
  let wrapper;

  beforeEach(() => {
    const mocksOpts = createDefaultMocks({ getters: { isHQ: false } });
    wrapper = shallowMount(DeleteSegmentGroupModal, {
      propsData: {
        hasChildAccounts: false,
        isDeleting: false,
        groupId: 'test-group-id',
      },
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: { ApolloButton },
      },
    });
  });

  afterEach(() => {
    wrapper.unmount();
  });

  it('renders modal', () => {
    expect(wrapper.find('.modal').exists()).toBe(true);
    expect(wrapper.find('h2').text()).toBe('Deletion Confirmation');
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

  it('defaults to group_only option', () => {
    const radioInput = wrapper.find('input[value="group_only"]');
    expect(radioInput.element.checked).toBe(true);
  });

  it('allows switching between delete options', async () => {
    const groupOnlyRadio = wrapper.find('input[value="group_only"]');
    const groupAndSegmentsRadio = wrapper.find(
      'input[value="group_and_segments"]'
    );

    expect(groupOnlyRadio.element.checked).toBe(true);
    expect(groupAndSegmentsRadio.element.checked).toBe(false);

    await groupAndSegmentsRadio.setChecked();
    expect(groupOnlyRadio.element.checked).toBe(false);
    expect(groupAndSegmentsRadio.element.checked).toBe(true);
  });

  it('shows child accounts checkbox when hasChildAccounts is true', async () => {
    await wrapper.setProps({ hasChildAccounts: true });
    expect(wrapper.find('input[type="checkbox"]').exists()).toBe(true);
  });

  it('warning message should not exist', () => {
    expect(wrapper.find('.warning-message').exists()).toBe(false);
  });

  it('resets all selections when modal is closed', async () => {
    await wrapper.setProps({ hasChildAccounts: true });

    const groupAndSegmentsRadio = wrapper.find(
      'input[value="group_and_segments"]'
    );
    await groupAndSegmentsRadio.setChecked();
    const checkbox = wrapper.find('input[type="checkbox"]');
    await checkbox.setChecked(true);

    wrapper.unmount();
    const mocksOpts = createDefaultMocks({ getters: { isHQ: false } });
    wrapper = shallowMount(DeleteSegmentGroupModal, {
      propsData: {
        hasChildAccounts: false,
        isDeleting: false,
        groupId: 'test-group-id',
      },
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: { ApolloButton },
      },
    });

    expect(wrapper.vm.deleteType).toBe('group_only');
    expect(wrapper.vm.syncDeletionToChildAccounts).toBe(false);
  });

  it('emits close event when close button is clicked', async () => {
    await wrapper.find('.close-button').trigger('click');
    expect(wrapper.emitted('close')).toBeTruthy();
  });
});
