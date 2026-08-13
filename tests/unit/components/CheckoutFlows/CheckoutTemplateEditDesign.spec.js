import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import * as api from '@/api';
import updateLandingPageURL from '@/utils/updateLandingPageURL';
import CheckoutTemplateEditDesign from '@/components/CheckoutFlows/CheckoutTemplateEditDesign.vue';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/api', () => ({
  getLandingPageTemplatePreview: jest.fn(),
  updateCheckoutFlow: jest.fn(),
  uploadImageCheckoutFlow: jest.fn(),
}));

jest.mock('@/utils/updateLandingPageURL', () => jest.fn((html) => html));

const PREVIEW_HTML =
  '<!DOCTYPE html><html><body><script src="https://assets.brandbot.com/landing-pages/js/app.js"></script></body></html>';

const mockTemplate = {
  id: 1,
  fields: JSON.stringify([
    { key: 'button_color', type: 'color', order: 1, default: '#fff' },
  ]),
};

const mockCheckoutflow = {
  id: 42,
  uuid: 'test-uuid-1234',
  settings: {
    template: { button_color: '#000' },
  },
};

function mountComponent(featureFlagEnabled = false) {
  return shallowMount(CheckoutTemplateEditDesign, {
    props: {
      checkoutflow: mockCheckoutflow,
      template: mockTemplate,
    },
    ...createDefaultMocks({
      featureFlags: {
        landingPageEditDesignUrlRewrite: featureFlagEnabled,
      },
      getters: {
        currentAccountSubdomain: 'testaccount',
      },
    }),
  });
}

describe('CheckoutTemplateEditDesign.vue', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.getLandingPageTemplatePreview.mockResolvedValue(PREVIEW_HTML);
  });

  describe('fetchPreview', () => {
    it('calls getLandingPageTemplatePreview with correct payload', async () => {
      const wrapper = mountComponent(false);
      await wrapper.vm.fetchPreview();

      expect(api.getLandingPageTemplatePreview).toHaveBeenCalledWith(
        {
          checkoutflow_uuid: mockCheckoutflow.uuid,
          template_id: mockTemplate.id,
        },
        'testaccount'
      );
    });

    describe('when landingPageEditDesignUrlRewrite flag is OFF', () => {
      it('does NOT call updateLandingPageURL', async () => {
        const wrapper = mountComponent(false);

        await wrapper.vm.fetchPreview();
        await wrapper.vm.$nextTick();

        expect(updateLandingPageURL).not.toHaveBeenCalled();
      });

      it('writes the raw preview HTML into the iframe', async () => {
        const mockIframe = {
          contentWindow: {
            document: { open: jest.fn(), write: jest.fn(), close: jest.fn() },
          },
        };
        jest.spyOn(document, 'getElementById').mockReturnValue(mockIframe);

        const wrapper = mountComponent(false);
        await wrapper.vm.fetchPreview();
        await wrapper.vm.$nextTick();

        expect(mockIframe.contentWindow.document.write).toHaveBeenCalledWith(
          PREVIEW_HTML
        );
      });
    });

    describe('when landingPageEditDesignUrlRewrite flag is ON', () => {
      it('calls updateLandingPageURL with the preview response', async () => {
        const wrapper = mountComponent(true);

        await wrapper.vm.fetchPreview();
        await wrapper.vm.$nextTick();

        expect(updateLandingPageURL).toHaveBeenCalledWith(PREVIEW_HTML);
      });

      it('writes the transformed HTML into the iframe', async () => {
        const TRANSFORMED_HTML =
          '<!DOCTYPE html><html><body><script src="https://assets.brandbot.com/landing-page-service/prod/js/app.js"></script></body></html>';
        updateLandingPageURL.mockReturnValue(TRANSFORMED_HTML);

        const mockIframe = {
          contentWindow: {
            document: { open: jest.fn(), write: jest.fn(), close: jest.fn() },
          },
        };
        jest.spyOn(document, 'getElementById').mockReturnValue(mockIframe);

        const wrapper = mountComponent(true);
        await wrapper.vm.fetchPreview();
        await wrapper.vm.$nextTick();

        expect(mockIframe.contentWindow.document.write).toHaveBeenCalledWith(
          TRANSFORMED_HTML
        );
      });

      it('still writes preview HTML if updateLandingPageURL throws', async () => {
        updateLandingPageURL.mockImplementation(() => {
          throw new Error('transform error');
        });

        const mockIframe = {
          contentWindow: {
            document: { open: jest.fn(), write: jest.fn(), close: jest.fn() },
          },
        };
        jest.spyOn(document, 'getElementById').mockReturnValue(mockIframe);

        const wrapper = mountComponent(true);
        await wrapper.vm.fetchPreview();
        await wrapper.vm.$nextTick();

        expect(mockIframe.contentWindow.document.write).toHaveBeenCalledWith(
          PREVIEW_HTML
        );
      });
    });
  });

  describe('changeLogo', () => {
    it('uploads, persists template via updateCheckoutFlow, then refreshes preview', async () => {
      const templateWithImage = {
        ...mockTemplate,
        fields: JSON.stringify([
          { key: 'hero_image', type: 'image', order: 1, default: '' },
        ]),
      };

      api.uploadImageCheckoutFlow.mockResolvedValue({
        url: 'https://assets.brandbot.com/new.png',
      });
      api.updateCheckoutFlow.mockResolvedValue({ message: 'ok' });

      const mockIframe = {
        contentWindow: {
          document: { open: jest.fn(), write: jest.fn(), close: jest.fn() },
        },
      };
      jest.spyOn(document, 'getElementById').mockReturnValue(mockIframe);

      const wrapper = shallowMount(CheckoutTemplateEditDesign, {
        props: {
          checkoutflow: mockCheckoutflow,
          template: templateWithImage,
        },
        ...createDefaultMocks({
          featureFlags: {
            landingPageEditDesignUrlRewrite: false,
          },
          getters: {
            currentAccountSubdomain: 'testaccount',
          },
        }),
      });

      await flushPromises();
      await wrapper.vm.$nextTick();
      api.getLandingPageTemplatePreview.mockClear();

      const file = new File(['x'], 'logo.png', { type: 'image/png' });
      await wrapper.vm.changeLogo({
        data: { key: 'hero_image' },
        file,
      });
      await flushPromises();
      await wrapper.vm.$nextTick();

      expect(api.uploadImageCheckoutFlow).toHaveBeenCalledTimes(1);
      expect(api.updateCheckoutFlow).toHaveBeenCalledWith(
        {
          settings: {
            template: expect.objectContaining({
              hero_image: 'https://assets.brandbot.com/new.png',
              button_color: '#000',
            }),
          },
        },
        mockCheckoutflow.id
      );
      expect(api.getLandingPageTemplatePreview).toHaveBeenCalled();
    });
  });

  describe('formFields initialization', () => {
    const SAVED_LOGO_URL =
      'https://testaccount.brandbot-checkout.com/saved-logo.png';
    const TEMPLATE_DEFAULT_LOGO =
      'https://assets.brandbot.com/accounts/0/template-default-logo.png';

    const templateWithLogo = {
      id: 1,
      fields: JSON.stringify([
        {
          key: 'key-logo',
          type: 'image',
          order: 0,
          default: TEMPLATE_DEFAULT_LOGO,
        },
        { key: 'button_color', type: 'color', order: 1, default: '#fff' },
      ]),
    };

    const checkoutflowWithSavedLogo = {
      id: 42,
      uuid: 'test-uuid-1234',
      settings: {
        template: {
          'key-logo': SAVED_LOGO_URL,
          button_color: '#000',
        },
      },
    };

    function mountWithLogo() {
      return shallowMount(CheckoutTemplateEditDesign, {
        props: {
          checkoutflow: checkoutflowWithSavedLogo,
          template: templateWithLogo,
        },
        ...createDefaultMocks({
          featureFlags: { landingPageEditDesignUrlRewrite: false },
          getters: { currentAccountSubdomain: 'testaccount' },
        }),
      });
    }

    it('loads the saved key-logo URL into formFields instead of the template default', () => {
      const wrapper = mountWithLogo();

      expect(wrapper.vm.formFields['key-logo']).toBe(SAVED_LOGO_URL);
      expect(wrapper.vm.formFields['key-logo']).not.toBe(TEMPLATE_DEFAULT_LOGO);
      expect(wrapper.vm.formFields.button_color).toBe('#000');
    });

    it('preserves the saved key-logo when saveDetails sends the template payload', async () => {
      api.updateCheckoutFlow.mockResolvedValue({ message: 'ok' });

      const wrapper = mountWithLogo();
      wrapper.vm.saveDetails();
      await flushPromises();

      expect(api.updateCheckoutFlow).toHaveBeenCalledWith(
        {
          settings: {
            template: expect.objectContaining({
              'key-logo': SAVED_LOGO_URL,
              button_color: '#000',
            }),
          },
        },
        checkoutflowWithSavedLogo.id
      );
    });
  });
});
