import { mount } from '@vue/test-utils';
import EmailHeader from '@/components/FullEmailEditor/EmailHeader.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

describe('EmailHeader.vue', () => {
  const createWrapper = (props = {}) => {
    return mount(EmailHeader, {
      propsData: {
        title: 'Test Email',
        ...props,
      },
      ...createDefaultMocks(
        {},
        {
          $filters: { dateTime: (date) => date },
        }
      ),
    });
  };

  it('displays the title correctly', () => {
    const wrapper = createWrapper();
    expect(wrapper.find('.page-title').text()).toBe('Test Email');
  });

  it('shows loading spinner when saving and has lastUpdated', () => {
    const wrapper = createWrapper({
      saving: true,
      lastUpdated: '2024-01-01',
    });
    expect(wrapper.find('.bb-loader').exists()).toBe(true);
  });

  it('shows last updated time when not saving', () => {
    const wrapper = createWrapper({
      lastUpdated: '2024-01-01',
      saving: false,
    });
    expect(wrapper.find('.updated').text()).toContain(
      'Last updated 2024-01-01'
    );
  });

  it('emits close event when campaign item save button is clicked', async () => {
    const wrapper = createWrapper({
      campaignItem: {},
    });
    const button = wrapper.find('button');
    await button.trigger('click');
    expect(wrapper.emitted().close).toBeTruthy();
  });

  it('shows company brand link when showCompanyBrand is true', () => {
    const wrapper = createWrapper({ showCompanyBrand: true });
    expect(wrapper.find('.company-brand').exists()).toBe(true);
  });

  it('hides company brand link when showCompanyBrand is false', () => {
    const wrapper = createWrapper({ showCompanyBrand: false });
    expect(wrapper.find('.company-brand').exists()).toBe(false);
  });

  it('toggles exit menu when dropdown button is clicked', async () => {
    const wrapper = createWrapper({ scheduledEmail: {} });
    await nextTick();

    const button = wrapper.find('.xpl-button--primary');
    expect(button.exists()).toBe(true);

    await button.trigger('click');
    await nextTick();

    expect(wrapper.vm.exitMenu).toBe(true);
    expect(wrapper.find('.dropdown-menu.show').exists()).toBe(true);
  });

  it('shows footer editor text when editingFooter is true', () => {
    const wrapper = createWrapper({ isEditingFooter: true });
    expect(wrapper.text()).toContain('Email Footer Editor');
  });

  it('emits close-and-queue when save as ready is clicked', async () => {
    const wrapper = createWrapper({
      scheduledEmail: {},
      saveValidator: true,
    });
    // Click the dropdown button
    const dropdownButton = wrapper.find('button');
    await dropdownButton.trigger('click');
    await nextTick();

    // Click the save as ready option
    const saveReadyButton = wrapper.find('.dropdown-item:last-child');
    await saveReadyButton.trigger('click');
    expect(wrapper.emitted()['close-and-queue']).toBeTruthy();
  });

  it('emits open-brand when company brand is clicked', async () => {
    const wrapper = createWrapper({ showCompanyBrand: true });
    const brandLink = wrapper.find('.company-brand');
    await brandLink.trigger('click');
    expect(wrapper.emitted()['open-brand']).toBeTruthy();
  });

  it('emits close-footer when footer save button is clicked', async () => {
    const wrapper = createWrapper({ isEditingFooter: true });
    const button = wrapper.find('button');
    await button.trigger('click');
    expect(wrapper.emitted()['close-footer']).toBeTruthy();
  });
});
