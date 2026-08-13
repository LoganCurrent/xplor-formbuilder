import { mount } from '@vue/test-utils';
import Apps from '@/components/Apps/Apps';
import { createDefaultMocks } from 'tests/test-helpers';

describe('Apps.vue', () => {
  it('Renders properly for MT vendor', async () => {
    const wrapper = mount(Apps, {
      ...createDefaultMocks({
        getters: { activeVendor: 'marianatek', liveStreamManagerEnabled: true },
      }),
    });
    expect(wrapper.find('[data-test-landing-page]').exists()).toBe(true);
    expect(wrapper.find('[data-test-forms]').exists()).toBe(true);
    expect(wrapper.find('[data-test-waivers]').exists()).toBe(true);
    expect(wrapper.find('[data-test-live-stream]').exists()).toBe(true);
    expect(wrapper.find('[data-test-sms]').exists()).toBe(false);
  });

  it('Renders properly for matt vendor, no live stream', async () => {
    const wrapper = mount(Apps, {
      ...createDefaultMocks({
        state: { user: { current_account: { active_vendors: ['matt'] } } },
        getters: { activeVendor: 'matt', liveStreamManagerEnabled: false },
      }),
      propsData: {},
    });
    expect(wrapper.find('[data-test-landing-page]').exists()).toBe(true);
    expect(wrapper.find('[data-test-forms]').exists()).toBe(true);
    expect(wrapper.find('[data-test-waivers]').exists()).toBe(true);
    expect(wrapper.find('[data-test-live-stream]').exists()).toBe(false);
    expect(wrapper.find('[data-test-sms]').exists()).toBe(false);
  });

  it('Renders properly for pike vendor, no live stream or landing pages', async () => {
    const wrapper = mount(Apps, {
      ...createDefaultMocks({
        state: { user: { current_account: { active_vendors: ['pike13'] } } },
        getters: { activeVendor: 'pike13', isUIAVendor: true, liveStreamManagerEnabled: true },
      }),
      propsData: {},
    });
    expect(wrapper.find('[data-test-landing-page]').exists()).toBe(false);
    expect(wrapper.find('[data-test-forms]').exists()).toBe(true);
    expect(wrapper.find('[data-test-waivers]').exists()).toBe(true);
    expect(wrapper.find('[data-test-live-stream]').exists()).toBe(true);
    expect(wrapper.find('[data-test-sms]').exists()).toBe(false);
  });
  it('Renders properly for mt vendor, with targeted sms, routes properly on click', async () => {
    const mockRouter = { push: jest.fn() };
    const wrapper = mount(Apps, {
      ...createDefaultMocks({
        state: {
          user: {
            current_account: {
              active_vendors: ['marianatek'],
              sms_enabled: true,
              franchises: ['aqua-tots'],
            },
          },
        },
        getters: { activeVendor: 'marianatek', liveStreamManagerEnabled: true },
      }, { $router: mockRouter }),
      propsData: {},
    });
    expect(wrapper.find('[data-test-landing-page]').exists()).toBe(true);
    expect(wrapper.find('[data-test-forms]').exists()).toBe(true);
    expect(wrapper.find('[data-test-waivers]').exists()).toBe(true);
    expect(wrapper.find('[data-test-live-stream]').exists()).toBe(true);
    expect(wrapper.find('[data-test-sms]').exists()).toBe(true);
    //  Routes properly on click
    await wrapper.find('[data-test-live-stream]').trigger('click');
    expect(mockRouter.push).toHaveBeenCalledTimes(1);
    expect(mockRouter.push).toHaveBeenCalledWith('/apps/class-reminders');
  });
});
