import { mount } from '@vue/test-utils';
import ConfirmDeleteMergeTagModal from '@/components/Settings/ConfirmDeleteMergeTagModal.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
describe('MergeTagDialog.vue', () => {
  let wrapper;

  beforeEach(() => {
    wrapper = mount(ConfirmDeleteMergeTagModal, {
      ...createDefaultMocks(),
      propsData: {
        mergeTag: { label: 'Test Tag' },
        tab: 'franchise',
      },
    });
  });

  it('renders the dialog correctly', () => {
    expect(wrapper.find('#merge_tag_dialog').exists()).toBe(true);
  });

  it('opens the modal when openModal is called', async () => {
    await wrapper.vm.openModal();
    expect(wrapper.vm.delete_merge_tag_modal).toBe(true);
  });

  it('closes the modal when handleCancel is called', async () => {
    await wrapper.vm.openModal();
    wrapper.vm.handleCancel();
    await nextTick();
    expect(wrapper.vm.delete_merge_tag_modal).toBe(false);
  });

  it('emits handleDelete event when handleConfirm is called', async () => {
    await wrapper.vm.openModal();
    wrapper.vm.handleConfirm();
    await nextTick();
    expect(wrapper.emitted().handleDelete).toBeTruthy();
    expect(wrapper.vm.delete_merge_tag_modal).toBe(false);
  });

  it('renders the checkbox when tab is "franchise"', async () => {
    await wrapper.vm.openModal();
    wrapper.setProps({ tab: 'franchise' });
    await nextTick();
    expect(
      wrapper.find('#delete-in-associated-child-accounts-checkbox').exists()
    ).toBe(true);
  });

  it('does not render the checkbox when tab is not "franchise"', async () => {
    await wrapper.vm.openModal();

    wrapper.setProps({ tab: 'other' });
    await nextTick();
    expect(
      wrapper.find('#delete-in-associated-child-accounts-checkbox').exists()
    ).toBe(false);
  });
  it('modal should be closed by default', () => {
    expect(wrapper.vm.delete_merge_tag_modal).toBe(false);
  });

  it('resets delete_in_associated_child_accounts when modal is closed', async () => {
    await wrapper.vm.openModal();
    wrapper.vm.delete_in_associated_child_accounts = true;
    wrapper.vm.handleCancel();
    await nextTick();
    expect(wrapper.vm.delete_in_associated_child_accounts).toBe(false);
  });

  it('emits handleDelete with correct checkbox state', async () => {
    await wrapper.vm.openModal();
    wrapper.vm.delete_in_associated_child_accounts = true;
    wrapper.vm.handleConfirm();
    await nextTick();
    expect(wrapper.emitted().handleDelete[0]).toEqual([true]);
  });
});
