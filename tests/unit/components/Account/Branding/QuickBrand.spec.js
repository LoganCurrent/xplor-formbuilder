import QuickBrand from '@/components/Account/Branding/QuickBrand.vue';
import authAxios from '@/api/AuthAxios';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const DEFAULT_BRANDING_PREVIEW = {
  preview_html: '<html><body>preview</body></html>',
  metadata: {
    primary_color: '#3597DE',
    logo_width: '200px',
    header_font_family: 'Ubuntu, Helvetica, Arial, sans-serif',
  },
};

function setupBrandingRoutes(preview = DEFAULT_BRANDING_PREVIEW) {
  resetIntegrationsAuthAxiosMocks();
  setupIntegrationsAuthAxiosGet({
    'brand-builder': preview,
  });
  setupIntegrationsAuthAxiosPut({
    'brand-builder/1': { updated: true },
  });
  setupIntegrationsAuthAxiosPost({
    'brand-builder': {
      logo: 'https://assets.brandbot.com/accounts/123/new.png',
    },
  });
}

function createWrapper(storeOverrides = {}) {
  const mocksOpts = createDefaultMocks(storeOverrides);
  return {
    wrapper: mount(QuickBrand, {
      ...mocksOpts,
      stubs: {
        Sketch: true,
        FontFamilySelector: true,
      },
    }),
    mocksOpts,
  };
}

function withAccountEmailsMetadata(metadata = {}) {
  return {
    state: {
      user: {
        current_account: {
          id: 1234,
          account_emails_metadata: metadata,
        },
      },
    },
  };
}

function mockPreviewIframe() {
  const doc = {
    open: jest.fn(),
    write: jest.fn(),
    close: jest.fn(),
    body: { offsetHeight: 100 },
  };
  const fakeIframe = {
    contentWindow: { document: doc },
    addEventListener: jest.fn(),
    style: {},
  };
  jest.spyOn(document, 'getElementById').mockReturnValue(fakeIframe);
}

describe('QuickBrand.vue', () => {
  beforeEach(() => {
    setupBrandingRoutes();
    mockPreviewIframe();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  describe('logoIsPlaceholderOrMissing computed', () => {
    test('is true when logo is null', async () => {
      const { wrapper } = createWrapper(
        withAccountEmailsMetadata({ logo: null })
      );
      await nextTick();
      await flushPromises();

      expect(wrapper.vm.logoIsPlaceholderOrMissing).toBe(true);
      expect(wrapper.find('.step-number').exists()).toBe(true);
      expect(wrapper.find('label').element.textContent).toContain(
        'Upload your logo'
      );
    });

    test('is true when logo is undefined', async () => {
      const { wrapper } = createWrapper(withAccountEmailsMetadata({}));
      await nextTick();
      expect(wrapper.vm.logoIsPlaceholderOrMissing).toBe(true);
    });

    test('is true when account_emails_metadata is missing', async () => {
      const { wrapper } = createWrapper({
        state: {
          user: {
            current_account: { id: 1234 },
          },
        },
      });
      await nextTick();
      expect(wrapper.vm.logoIsPlaceholderOrMissing).toBe(true);
    });

    test('is true when logo contains "placeholder"', async () => {
      const { wrapper } = createWrapper(
        withAccountEmailsMetadata({
          logo: 'https://example.com/placeholder-logo.png',
        })
      );
      await nextTick();
      expect(wrapper.vm.logoIsPlaceholderOrMissing).toBe(true);
    });

    test('is false when logo is a real URL without placeholder', async () => {
      const { wrapper } = createWrapper(
        withAccountEmailsMetadata({
          logo: 'https://assets.brandbot.com/accounts/123/abc.png',
        })
      );
      await nextTick();
      expect(wrapper.vm.logoIsPlaceholderOrMissing).toBe(false);
      expect(wrapper.find('label').element.textContent).toContain(
        'Upload a new logo'
      );
    });
  });

  describe('fetchBrandingPreview', () => {
    test('loads branding preview via authAxios on mount', async () => {
      const { wrapper } = createWrapper(
        withAccountEmailsMetadata({ logo: null })
      );
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith('brand-builder');
      expect(wrapper.vm.preview_html).toBe(
        DEFAULT_BRANDING_PREVIEW.preview_html
      );
      expect(wrapper.vm.primary_color.hex).toBe(
        DEFAULT_BRANDING_PREVIEW.metadata.primary_color
      );
      expect(wrapper.vm.logo_width).toBe('200');
      expect(wrapper.vm.main_font.value).toBe(
        DEFAULT_BRANDING_PREVIEW.metadata.header_font_family
      );
    });

    test('handles missing logo_width without throwing', async () => {
      setupBrandingRoutes({
        preview_html: '<html></html>',
        metadata: {
          primary_color: '#3597DE',
          header_font_family: 'Ubuntu, Helvetica, Arial, sans-serif',
        },
      });

      const { wrapper } = createWrapper(
        withAccountEmailsMetadata({ logo: null })
      );
      await nextTick();
      await flushPromises();

      expect(wrapper.vm.logo_width).toBeNull();
    });

    test('handles logo_width as number (no px suffix)', async () => {
      setupBrandingRoutes({
        preview_html: '<html></html>',
        metadata: {
          primary_color: '#3597DE',
          logo_width: 150,
          header_font_family: 'Ubuntu, Helvetica, Arial, sans-serif',
        },
      });

      const { wrapper } = createWrapper(
        withAccountEmailsMetadata({ logo: null })
      );
      await nextTick();
      await flushPromises();

      expect(wrapper.vm.logo_width).toBe('150');
    });
  });

  describe('saveBrandingMetadata', () => {
    test('saves metadata via authAxios when logo width is edited', async () => {
      jest.useFakeTimers();

      const { wrapper } = createWrapper(
        withAccountEmailsMetadata({
          logo: 'https://assets.brandbot.com/accounts/123/abc.png',
        })
      );
      await flushPromises();
      jest.mocked(authAxios.get).mockClear();

      await wrapper.setData({ logo_width: '250' });
      await wrapper.find('input.form-control').trigger('input');
      jest.advanceTimersByTime(300);
      await flushPromises();

      expect(authAxios.put).toHaveBeenCalledWith('brand-builder/1', {
        primary_color: '#3597DE',
        header_font_family: 'Ubuntu, Helvetica, Arial, sans-serif',
        logo_width: '250px',
      });
      expect(authAxios.get).toHaveBeenCalledWith('brand-builder');
    });
  });

  describe('saveBrandingLogo', () => {
    test('uploads logo via authAxios when a file is selected', async () => {
      const { wrapper, mocksOpts } = createWrapper(
        withAccountEmailsMetadata({ logo: null })
      );
      mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue({});
      await flushPromises();

      const file = new File(['logo-content'], 'logo.png', {
        type: 'image/png',
      });
      const input = wrapper.find('#logo_file');
      Object.defineProperty(input.element, 'files', { value: [file] });
      await input.trigger('change');
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'brand-builder',
        expect.any(FormData)
      );
      const formData = jest
        .mocked(authAxios.post)
        .mock.calls.find(([url]) => url === 'brand-builder')[1];
      expect(formData.get('type')).toBe('image');
      expect(formData.get('logo_file')).toBe(file);
      expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
        'refreshUser'
      );
      expect(authAxios.get).toHaveBeenCalledWith('brand-builder');
    });
  });
});
