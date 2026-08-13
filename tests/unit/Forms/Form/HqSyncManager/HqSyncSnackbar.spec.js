import HqSyncSnackbar from '@/components/Forms/Form/HqSyncManager/HqSyncSnackbar.vue';
import { mount, shallowMount } from '@vue/test-utils';
import { createDefaultMocks, findWrapperMatching } from 'tests/test-helpers';
describe('HqSyncSnackbar.vue', () => {
  const propsData = {
    selectedAccounts: {},
    unselectAll: jest.fn(),
    syncAll: jest.fn(),
    updateAll: jest.fn(),
  };

  const mocksOpts = createDefaultMocks();

  afterEach(() => jest.clearAllMocks());

  it('Renders properly from default state', async () => {
    const wrapper = shallowMount(HqSyncSnackbar, {
      propsData,
      ...mocksOpts,
    });

    expect(wrapper.exists()).toBeTruthy();
  });

  it('Emits correct event for bulk access control', async () => {
    const wrapper = mount(HqSyncSnackbar, {
      propsData,
      ...mocksOpts,
    });

    // Find the access control ApolloSelect by data-test attribute
    const accessControlSelect = findWrapperMatching(
      wrapper.findAllComponents({ name: 'ApolloSelect' }),
      (w) => w.attributes('data-test-bulk-access-control') !== undefined
    );

    // Verify the choices are correct
    const choices = accessControlSelect.props('choices');
    expect(choices).toEqual([
      { label: 'Can Edit', value: 'STANDARD', disabled: false },
      { label: 'View Only', value: 'READ_ONLY', disabled: false },
    ]);

    // Simulate selecting "Can Edit" option
    await accessControlSelect.vm.$emit('change', 'STANDARD');
    expect(wrapper.emitted().updateAll).toBeTruthy();
    const [[event]] = wrapper.emitted().updateAll;
    expect(event.access).toEqual('STANDARD');
  });

  it('Emits correct event for bulk status change', async () => {
    const wrapper = mount(HqSyncSnackbar, {
      propsData,
      ...mocksOpts,
    });

    // Find the status ApolloSelect (first one without data-test-bulk-access-control)
    const statusSelect = findWrapperMatching(
      wrapper.findAllComponents({ name: 'ApolloSelect' }),
      (w) => w.attributes('data-test-bulk-access-control') === undefined
    );

    // Verify the choices are correct
    const choices = statusSelect.props('choices');
    expect(choices).toEqual([
      { label: 'Publish', value: true, disabled: false },
      { label: 'Unpublish', value: false, disabled: false },
    ]);

    // Simulate selecting "Unpublish" option
    await statusSelect.vm.$emit('change', false);
    expect(wrapper.emitted().updateAll).toBeTruthy();
    const [[event]] = wrapper.emitted().updateAll;
    expect(event.status).toEqual(false);
  });

  it('Emits correct event for bulk publish', async () => {
    const wrapper = mount(HqSyncSnackbar, {
      propsData,
      ...mocksOpts,
    });

    const bulkSyncButton = wrapper.find('[data-test-bulk-sync]');
    await bulkSyncButton.trigger('click');
    expect(wrapper.emitted().syncAll).toBeTruthy();
  });

  it('Emits correct event for bulk unselect checkbox and button', async () => {
    const wrapper = mount(HqSyncSnackbar, {
      propsData,
      ...mocksOpts,
    });

    const bulkUnselectButton = wrapper.find('[data-test-bulk-unselect]');
    await bulkUnselectButton.trigger('click');
    expect(wrapper.emitted().unselectAll).toBeTruthy();
    const bulkUnselectCheckbox = wrapper.find('[data-test-bulk-checkbox]');
    await bulkUnselectCheckbox.trigger('change');
    expect(wrapper.emitted().unselectAll).toBeTruthy();
  });
});
