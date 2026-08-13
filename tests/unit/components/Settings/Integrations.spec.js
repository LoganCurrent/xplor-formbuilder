import Integrations from '@/components/Settings/Integrations.vue';
import * as api from '@/api';
import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/api');
jest.mock('@/event-bus', () => ({
  $on: jest.fn(),
  $off: jest.fn(),
  $emit: jest.fn(),
}));

const UIA_VENDORS = [
  'marianatek',
  'membr',
  'field_services_sandbox',
  'fieldedge',
];

function mountIntegrations({
  activeVendor = 'marianatek',
  sessionExternalId = 'session-external-id',
  contextExternalId = sessionExternalId,
} = {}) {
  const mocksOpts = createDefaultMocks({
    state: {
      user: {
        current_account: {
          id: 100,
          external_id: sessionExternalId,
          active_vendors: [activeVendor],
        },
      },
    },
    getters: {
      activeVendor,
      contextAccount: {
        id: 200,
        external_id: contextExternalId,
        active_vendors: [activeVendor],
      },
      isUIAVendor: true,
      activeVendorDisplayName: 'Test Vendor',
    },
  });

  return shallowMount(Integrations, {
    ...mocksOpts,
    global: {
      ...mocksOpts.global,
      stubs: {
        ...mocksOpts.global?.stubs,
        BbCard: {
          template: '<div class="bb-card"><slot /><slot name="header" /></div>',
        },
        ApolloPopover: true,
        ApolloButton: true,
        ApolloIcon: true,
        ApolloDropdownOption: true,
        ConnectMindbody: true,
        ConnectPerkville: true,
        ConnectVimeo: true,
      },
    },
  });
}

describe('Integrations.vue — UIA Integration card (BTQ2-147)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.getActiveIntegrations.mockResolvedValue({ integrations: [] });
    api.getMTLinkedLocations.mockResolvedValue({ locations: [] });
  });

  it.each(UIA_VENDORS)(
    'shows the UIA card for %s when contextAccount has an external_id',
    async (vendor) => {
      const wrapper = mountIntegrations({
        activeVendor: vendor,
        sessionExternalId: null,
        contextExternalId: 'route-external-id',
      });
      await flushPromises();

      expect(wrapper.vm.showUiaIntegrationCard).toBe(true);
      expect(wrapper.text()).toContain('UIA Integration');
      expect(wrapper.text()).toContain('External ID: route-external-id');
    }
  );

  it('hides the UIA card when contextAccount has no external_id even if the session account does', async () => {
    const wrapper = mountIntegrations({
      activeVendor: 'marianatek',
      sessionExternalId: 'session-external-id',
      contextExternalId: null,
    });
    await flushPromises();

    expect(wrapper.vm.showUiaIntegrationCard).toBe(false);
    expect(wrapper.text()).not.toContain('UIA Integration');
    expect(wrapper.text()).not.toContain('session-external-id');
  });

  it('displays the context account external_id, not the session account external_id', async () => {
    const wrapper = mountIntegrations({
      activeVendor: 'marianatek',
      sessionExternalId: 'session-external-id',
      contextExternalId: 'route-external-id',
    });
    await flushPromises();

    expect(wrapper.vm.contextExternalId).toBe('route-external-id');
    expect(wrapper.text()).toContain('External ID: route-external-id');
    expect(wrapper.text()).not.toContain('session-external-id');
  });

  it('hides the UIA card for non-UIA-card vendors even when contextAccount has an external_id', async () => {
    const wrapper = mountIntegrations({
      activeVendor: 'mindbody',
      contextExternalId: 'route-external-id',
    });
    await flushPromises();

    expect(wrapper.vm.showUiaIntegrationCard).toBe(false);
    expect(wrapper.text()).not.toContain('UIA Integration');
  });
});
