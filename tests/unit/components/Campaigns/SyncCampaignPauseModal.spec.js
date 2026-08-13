import { mount } from '@vue/test-utils';
import SyncCampaignPauseModal from '@/components/Campaigns/Campaign/SyncCampaignPauseModal.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import { nextTick } from 'vue';

describe('SyncCampaignPauseModal.vue', () => {
  let wrapper;

  const createWrapper = (props = {}) => {
    return mount(SyncCampaignPauseModal, {
      propsData: {
        visible: false,
        loading: false,
        ...props,
      },
    });
  };

  afterEach(() => {
    wrapper.unmount();
  });

  it('renders the component', () => {
    wrapper = createWrapper();
    expect(wrapper.exists()).toBe(true);
  });

  it('should initialize with default props', () => {
    wrapper = createWrapper();
    expect(wrapper.vm.visible).toBe(false);
    expect(wrapper.vm.loading).toBe(false);
  });

  it('should not display modal when visible is false', () => {
    wrapper = createWrapper({ visible: false });
    expect(wrapper.find('.modal').exists()).toBe(false);
  });

  it('should display modal when visible is true', async () => {
    wrapper = createWrapper({ visible: true });
    await nextTick();
    expect(wrapper.find('.modal').exists()).toBe(true);
    expect(wrapper.find('.modal').isVisible()).toBe(true);
  });

  it('should render the correct title', async () => {
    wrapper = createWrapper({ visible: true });
    await nextTick();

    const modalHeader = wrapper.find('.modal-header');
    expect(modalHeader.text()).toContain('Confirm Pause');
  });

  it('should render the confirmation text and list items', async () => {
    wrapper = createWrapper({ visible: true });
    await nextTick();

    const confirmationText = wrapper.find('.confirmation-text');
    expect(confirmationText.exists()).toBe(true);
    expect(confirmationText.text()).toBe('Are you sure you want to pause:');

    const listItems = wrapper.findAll('.pause-list li');
    expect(listItems.length).toBe(3);
    expect(listItems.at(0).text()).toBe('Entry into the automation');
    expect(listItems.at(1).text()).toBe('Exit from the automation');
    expect(listItems.at(2).text()).toBe(
      'All content items from being created or sent?'
    );
  });

  it('should render Cancel and Confirm buttons', async () => {
    wrapper = createWrapper({ visible: true });
    await nextTick();

    const cancelButton = wrapper.find('.cancel-button');
    const confirmButton = wrapper.find('.confirm-button');

    expect(cancelButton.exists()).toBe(true);
    expect(confirmButton.exists()).toBe(true);
    expect(cancelButton.text()).toBe('Cancel');
    expect(confirmButton.text()).toBe('Confirm');
  });

  it('should emit cancel event when Cancel button is clicked', async () => {
    wrapper = createWrapper({ visible: true });
    await nextTick();

    const cancelButton = wrapper.find('.cancel-button');
    await cancelButton.trigger('click');

    expect(wrapper.emitted().cancel).toBeTruthy();
    expect(wrapper.emitted().cancel.length).toBe(1);
  });

  it('should emit confirm event when Confirm button is clicked', async () => {
    wrapper = createWrapper({ visible: true });
    await nextTick();

    const confirmButton = wrapper.find('.confirm-button');
    await confirmButton.trigger('click');

    expect(wrapper.emitted().confirm).toBeTruthy();
    expect(wrapper.emitted().confirm.length).toBe(1);
  });

  it('should emit cancel event when close button is clicked', async () => {
    wrapper = createWrapper({ visible: true });
    await nextTick();

    const closeButton = wrapper.find('.btn-close-wrapper');
    await closeButton.trigger('click');

    expect(wrapper.emitted().cancel).toBeTruthy();
    expect(wrapper.emitted().cancel.length).toBe(1);
  });

  it('should show loading text on Confirm button when loading is true', async () => {
    wrapper = createWrapper({ visible: true, loading: true });
    await nextTick();

    const confirmButton = wrapper.find('.confirm-button');
    expect(confirmButton.text()).toBe('Confirming...');
  });

  it('should show normal text on Confirm button when loading is false', async () => {
    wrapper = createWrapper({ visible: true, loading: false });
    await nextTick();

    const confirmButton = wrapper.find('.confirm-button');
    expect(confirmButton.text()).toBe('Confirm');
  });

  it('should disable Confirm button when loading is true', async () => {
    wrapper = createWrapper({ visible: true, loading: true });
    await nextTick();

    const confirmButton = wrapper.find('.confirm-button');
    expect(confirmButton.element.disabled).toBe(true);
  });

  it('should enable Confirm button when loading is false', async () => {
    wrapper = createWrapper({ visible: true, loading: false });
    await nextTick();

    const confirmButton = wrapper.find('.confirm-button');
    expect(confirmButton.element.disabled).toBe(false);
  });

  it('should have correct modal structure', async () => {
    wrapper = createWrapper({ visible: true });
    await nextTick();

    expect(wrapper.find('.modal').exists()).toBe(true);
    expect(wrapper.find('.modal-dialog').exists()).toBe(true);
    expect(wrapper.find('.modal-content').exists()).toBe(true);
    expect(wrapper.find('.modal-header').exists()).toBe(true);
    expect(wrapper.find('.modal-body').exists()).toBe(true);
    expect(wrapper.find('.modal-footer').exists()).toBe(true);
  });

  it('should have proper component name', () => {
    wrapper = createWrapper();
    expect(wrapper.vm.$options.name).toBe('SyncCampaignPauseModal');
  });

  it('should have close icon in header', async () => {
    wrapper = createWrapper({ visible: true });
    await nextTick();

    const closeIcon = wrapper
      .find('.btn-close-wrapper')
      .findComponent(ApolloIcon);
    expect(closeIcon.exists()).toBe(true);
    expect(closeIcon.props('icon')).toBe('xmark');
  });
});
