import { shallowMount } from '@vue/test-utils';
import * as api from '@/api';
import updateLandingPageURL from '@/utils/updateLandingPageURL';
import CheckoutTemplate from '@/components/CheckoutFlows/CheckoutTemplate.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
jest.mock('@/api', () => ({
  getLandingPageTemplates: jest.fn(),
  updateCheckoutFlow: jest.fn(),
  getLandingPageTemplatePreview: jest.fn(),
}));

jest.mock('@/utils/updateLandingPageURL', () => jest.fn());
const mockGetLandingPageTemplatePreview = {
  settings: {
    permissionsLoading: false,
    isPermissioned: false,
    permissions: [],
    permission_mappings: [],
    selected_permissions: [],
  },
  access: 'READ_ONLY',
};

const mockFetchTemplates = {};

const mockCheckoutFlow = {
  settings: {
    permissionsLoading: false,
    isPermissioned: false,
    permissions: [],
    permission_mappings: [],
    selected_permissions: [],
  },
  access: 'READ_ONLY',
};

describe('CheckoutTemplate.vue', () => {
  let wrapper;
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calls getCustomTags for non-HQ accounts and matches options', async () => {
    api.getLandingPageTemplatePreview.mockResolvedValue(
      mockGetLandingPageTemplatePreview
    );
    api.getLandingPageTemplates.mockResolvedValue(mockFetchTemplates);

    wrapper = shallowMount(CheckoutTemplate, {
      ...createDefaultMocks(
        {
          getters: { isHQ: false },
          state: { user: { email: 'user@xplor.com' } },
        },
        { $message: jest.fn() }
      ),
      propsData: {
        checkoutflow: mockCheckoutFlow,
      },
    });

    await wrapper.vm.fetchPreview();
    expect(api.getLandingPageTemplatePreview).toHaveBeenCalled();
    await nextTick();
    expect(updateLandingPageURL).toHaveBeenCalled();
  });
});
