import { mount } from '@vue/test-utils';
import SyncMergeTagModal from '@/components/Settings/SyncMergeTagModal.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { render, screen, fireEvent, waitFor } from '@testing-library/vue';
describe('SyncMergeTagModal.vue', () => {
  let wrapper;
  const options = {
    ...createDefaultMocks(),
    propsData: {
      visible: true,
      mergeTag: {
        identifier: 'test_tag',
        label: 'Test Tag',
        value: 'Test Value',
      },
    },
    attachTo: document.body,
  };

  const renderComponent = () => {
    return render(SyncMergeTagModal, {
      ...options,
    });
  };
  const mountComponent = () => {
    return mount(SyncMergeTagModal, {
      ...options,
    });
  };

  beforeEach(() => {
    wrapper = null;
  });
  afterEach(() => {
    wrapper?.unmount();
  });

  it('renders the dialog correctly', () => {
    wrapper = mountComponent();
    expect(wrapper.find('[data-testid="sync-merge-tag-modal"]').exists()).toBe(
      true
    );
  });

  it('sets syncToChildAccounts to true by default', () => {
    wrapper = mountComponent();
    expect(wrapper.vm.syncToChildAccounts).toBe(true);
  });

  it('emits close event when handleClose is called', async () => {
    wrapper = mountComponent();
    wrapper.vm.handleClose();
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted().close).toBeTruthy();
  });

  it('emits save event with correct parameters when handleSave is called', async () => {
    wrapper = mountComponent();
    wrapper.vm.syncToChildAccounts = true;
    wrapper.vm.handleSave();
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted().save).toBeTruthy();
    expect(wrapper.emitted().save[0][0]).toEqual({
      mergeTag: {
        identifier: 'test_tag',
        label: 'Test Tag',
        value: 'Test Value',
      },
      syncToChildAccounts: true,
    });
  });

  it('emits save event with syncToChildAccounts=false when radio is set to No', async () => {
    wrapper = mountComponent();
    await wrapper.setData({ syncToChildAccounts: false });
    wrapper.vm.handleSave();
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted().save[0][0].syncToChildAccounts).toBe(false);
  });

  it('closes the modal when Cancel button is clicked', async () => {
    wrapper = mountComponent();
    const cancelButton = wrapper.findAll('xpl-button').at(0);
    await cancelButton.trigger('click');
    expect(wrapper.emitted().close).toBeTruthy();
  });

  it('saves changes when Save button is clicked', async () => {
    const { emitted } = renderComponent();
    const saveButton = await screen.findByText('Save');
    fireEvent.click(saveButton);
    await waitFor(() => {
      expect(emitted().save).toBeTruthy();
      expect(saveButton).toHaveProperty('variant', 'primary');
    });
  });
});
