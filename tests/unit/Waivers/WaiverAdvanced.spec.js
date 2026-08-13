import WaiverAdvanced from '@/components/Waivers/Waiver/WaiverAdvanced.vue';
import { mount } from '@vue/test-utils';
import waiver from 'tests/mock-data/waivers';
import { createDefaultMocks, getWrapperProps } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  updateForm: jest.fn(() => Promise.resolve({ message: 'Success' })),
  getMTWaivers: jest.fn(() =>
    Promise.resolve({ waivers: [], linked_waiver: null })
  ),
  createMTWaiver: jest.fn(() => Promise.resolve({ message: 'Success' })),
  linkMTWaiver: jest.fn(() => Promise.resolve({ message: 'Success' })),
  unlinkMTWaiver: jest.fn(() => Promise.resolve({ message: 'Success' })),
  vendorIntegration: {
    get: jest.fn(() => Promise.resolve([])),
    create: jest.fn(() => Promise.resolve()),
    delete: jest.fn(() => Promise.resolve()),
    getActiveIntegrations: jest.fn(() => []),
    getAvailableIntegrations: jest.fn(() =>
      Promise.resolve([
        {
          id: 1,
          vendor: 'MARIANATEK',
          task: 'CREATE_USER',
          sync: true,
          url: 'https://api.dev.xplorcs.com/forms-v2/mbo-create-user',
          created_at: '2024-08-20T09:18:22.148Z',
          updated_at: '2024-08-20T09:18:22.148Z',
          deleted_at: null,
        },
      ])
    ),
  },
}));

describe('WaiverAdvanced.vue', () => {
  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/assets/pdfs': { pdfs: [] },
      'accounts/integrations': {
        integrations: [
          { vendor: 'marianatek', confirmed: true, identifier: 11983 },
        ],
      },
    });
    setupIntegrationsAuthAxiosPost({
      'accounts/assets': { url: 'test.pdf' },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
  });

  const mocksOpts = createDefaultMocks();

  it('Waiver linking is disabled when the form is locked', async () => {
    const props = {
      form: {
        id: '123',
        access: 'READ_ONLY',
        settings: waiver.settings,
        fields: waiver.fields,
      },
    };

    const wrapper = mount(WaiverAdvanced, {
      ...mocksOpts,
      propsData: props,
    });
    // modifications are disabled when the form is locked / read_onlt
    ['link-waiver-to-mt-radio'].forEach((testLabel) => {
      const element = wrapper.find(`[${testLabel}]`);
      expect(getWrapperProps(element).disabled).toBeTruthy();
    });
  });

  describe('Redirect Type Detection', () => {
    it('should set redirect type to "pdf" when URL ends with .pdf', () => {
      const props = {
        form: {
          id: '123',
          access: 'STANDARD',
          settings: {
            ...waiver.settings,
            redirect: {
              active: true,
              url: 'https://example.com/document.pdf',
              message: 'Test message',
            },
          },
          fields: waiver.fields,
        },
      };

      const wrapper = mount(WaiverAdvanced, {
        ...mocksOpts,
        propsData: props,
      });

      expect(wrapper.vm.redirect.type).toBe('pdf');
    });

    it('should set redirect type to "url" when URL does not end with .pdf', () => {
      const props = {
        form: {
          id: '123',
          access: 'STANDARD',
          settings: {
            ...waiver.settings,
            redirect: {
              active: true,
              url: 'https://example.com/page',
              message: 'Test message',
            },
          },
          fields: waiver.fields,
        },
      };

      const wrapper = mount(WaiverAdvanced, {
        ...mocksOpts,
        propsData: props,
      });

      expect(wrapper.vm.redirect.type).toBe('url');
    });

    it('should not set redirect type when URL is null', () => {
      const props = {
        form: {
          id: '123',
          access: 'STANDARD',
          settings: {
            ...waiver.settings,
            redirect: {
              active: true,
              url: null,
              message: 'Test message',
            },
          },
          fields: waiver.fields,
        },
      };

      const wrapper = mount(WaiverAdvanced, {
        ...mocksOpts,
        propsData: props,
      });

      expect(wrapper.vm.redirect.type).toBe('url');
    });
  });
});
