import HomeLocationMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/HomeLocationMT';
import { mount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

describe('HomeLocationMT.vue', () => {
  const btnSelector = '[data-testid="sidebar-footer-save-button"]';

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/marianatek/linked-locations': {
        locations: [
          {
            name: 'pig pilates',
            id: 4237,
          },
          {
            name: 'chicken yoga',
            id: 666,
          },
        ],
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const RenderComponent = () => {
    return mount(HomeLocationMT, {
      ...createDefaultMocks({
        state: {
          user: {
            current_account: {
              active_vendors: ['marianatek'],
            },
          },
        },
        featureFlags: { newCustomAutomationSegment: true },
      }),
      propsData: {
        condition: {
          id: 1234,
          uuid: 'home-location-uuid',
          name: 'Home Location',
          description: '',
          vendor: 'marianatek',
        },
        editedRule: null,
        cancelProps: { label: 'Back', onClick: jest.fn() },
      },
    });
  };

  it('Renders enabled Save Condition only after locations are selected', async () => {
    const wrapper = RenderComponent();
    await nextTick();

    const saveBtn = wrapper.find(btnSelector);
    expect(saveBtn.exists()).toBe(true);
    expect(saveBtn.element.disabled).toBe(true);

    wrapper.setData({ selectedLocations: [wrapper.vm.locations[0]] });
    await nextTick();

    // Button should be enabled after selecting at least one location
    expect(wrapper.find(btnSelector).element.disabled).toBe(false);
  });
});
