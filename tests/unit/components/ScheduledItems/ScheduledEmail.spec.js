import ScheduledEmail from '@/components/ScheduledItems/ScheduledEmail.vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import authAxios from '@/api/AuthAxios';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getScheduledEmail: () =>
    Promise.resolve({
      scheduled_email: {
        id: '123',
        name: 'Test Email',
        status: 'scheduled',
        send_time: '2023-10-01T12:00:00Z',
        email_id: 'email-123',
      },
    }),
  deleteScheduledEmail: () => jest.fn(),
  getCommentsScheduledEmail: () => Promise.resolve({ comments: [] }),
}));

describe('ScheduledEmail.vue', () => {
  let mocksOpts;
  let routeGuardCallback;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
    resetIntegrationsAuthAxiosMocks();
  });

  const createWrapper = async (to, from) => {
    await ScheduledEmail.beforeRouteEnter(to, from, (cb) => {
      routeGuardCallback = cb;
    });

    const wrapper = mount(ScheduledEmail, {
      stubs: {},
      ...mocksOpts,
      propsData: {
        uuid: 'test-uuid',
      },
      data() {
        return {
          scheduled_email: {
            id: '123',
            name: 'Test Email',
            status: 'scheduled',
            send_time: '2023-10-01T12:00:00Z',
          },
        };
      },
    });

    routeGuardCallback(wrapper.vm);

    await flushPromises();
    await nextTick();

    return wrapper;
  };

  it('should render correctly', async () => {
    const wrapper = await createWrapper(
      {
        params: { uuid: 'test-uuid' },
      },
      {
        path: '/calendar/list',
      }
    );

    expect(wrapper.find('.scheduled-email').exists()).toBe(true);
  });

  it('should go back to the calendar list when the previous page is calendar list and back button is clicked', async () => {
    const wrapper = await createWrapper(
      {
        params: { uuid: 'test-uuid' },
      },
      {
        path: '/calendar/list',
      }
    );

    const backButton = wrapper.find('.go-back');
    await backButton.trigger('click');
    expect(wrapper.vm.$router.go).toHaveBeenCalledWith(-1);
  });

  it('should go back to the dashboard when the previous page is dashboard and back button is clicked', async () => {
    const wrapper = await createWrapper(
      {
        params: { uuid: 'test-uuid' },
      },
      {
        path: '/dashboard',
      }
    );

    const backButton = wrapper.find('.go-back');
    await backButton.trigger('click');
    expect(wrapper.vm.$router.go).toHaveBeenCalledWith(-1);
  });

  it('should go back to the calendar when the previous page is not calendar list and back button is clicked', async () => {
    const wrapper = await createWrapper(
      {
        params: { uuid: 'test-uuid' },
      },
      {
        path: '/test',
      }
    );

    const backButton = wrapper.find('.go-back');
    await backButton.trigger('click');

    expect(wrapper.vm.$router.push).toHaveBeenCalledWith('/calendar');
  });

  describe('getEmailPreview API coverage', () => {
    it('fetches email preview and loads it in iframe', async () => {
      const mockHtml = '<html><body><h1>Email Preview</h1><p>Content</p></body></html>';

      setupIntegrationsAuthAxiosGet({
        'emails/email-123/preview': {
          html: mockHtml,
          subject: 'Test Subject',
          preview_text: 'Test preview',
        },
      });

      const iframeMock = {
        contentWindow: {
          document: {
            open: jest.fn(),
            write: jest.fn(),
            close: jest.fn(),
          },
        },
        addEventListener: jest.fn(),
      };
      const getElementByIdSpy = jest
        .spyOn(document, 'getElementById')
        .mockReturnValue(iframeMock);

      const wrapper = await createWrapper(
        { params: { uuid: 'test-uuid' } },
        { path: '/calendar/list' }
      );

      await wrapper.setData({
        scheduled_email: {
          ...wrapper.vm.scheduled_email,
          email_id: 'email-123',
        },
      });

      await wrapper.vm.fetchEmailPreview();
      await flushPromises();
      await nextTick();

      expect(authAxios.get).toHaveBeenCalledWith('emails/email-123/preview');
      expect(iframeMock.contentWindow.document.write).toHaveBeenCalledWith(mockHtml);

      getElementByIdSpy.mockRestore();
    });

    it('handles numeric email IDs', async () => {
      setupIntegrationsAuthAxiosGet({
        'emails/456/preview': {
          html: '<html><body>Preview</body></html>',
          subject: 'Subject',
        },
      });

      const iframeMock = {
        contentWindow: {
          document: {
            open: jest.fn(),
            write: jest.fn(),
            close: jest.fn(),
          },
        },
        addEventListener: jest.fn(),
      };
      const getElementByIdSpy = jest
        .spyOn(document, 'getElementById')
        .mockReturnValue(iframeMock);

      const wrapper = await createWrapper(
        { params: { uuid: 'test-uuid' } },
        { path: '/calendar/list' }
      );

      await wrapper.setData({
        scheduled_email: {
          ...wrapper.vm.scheduled_email,
          email_id: 456,
        },
      });

      await wrapper.vm.fetchEmailPreview();
      await flushPromises();
      await nextTick();

      expect(authAxios.get).toHaveBeenCalledWith('emails/456/preview');

      getElementByIdSpy.mockRestore();
    });

    it('handles error when fetching email preview', async () => {
      jest.mocked(authAxios.get).mockRejectedValueOnce('Preview failed');

      const wrapper = await createWrapper(
        { params: { uuid: 'test-uuid' } },
        { path: '/calendar/list' }
      );

      await wrapper.setData({
        scheduled_email: {
          ...wrapper.vm.scheduled_email,
          email_id: 'email-999',
        },
      });

      await wrapper.vm.fetchEmailPreview();
      await flushPromises();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: 'Preview failed',
      });
    });

    it('sets loading state during preview fetch', async () => {
      setupIntegrationsAuthAxiosGet({
        'emails/email-123/preview': {
          html: '<html><body>Content</body></html>',
        },
      });

      const iframeMock = {
        contentWindow: {
          document: {
            open: jest.fn(),
            write: jest.fn(),
            close: jest.fn(),
          },
        },
        addEventListener: jest.fn(),
      };
      const getElementByIdSpy = jest
        .spyOn(document, 'getElementById')
        .mockReturnValue(iframeMock);

      const wrapper = await createWrapper(
        { params: { uuid: 'test-uuid' } },
        { path: '/calendar/list' }
      );

      await wrapper.setData({
        scheduled_email: {
          ...wrapper.vm.scheduled_email,
          email_id: 'email-123',
        },
      });

      const fetchPromise = wrapper.vm.fetchEmailPreview();
      expect(wrapper.vm.loading_preview).toBe(true);

      await fetchPromise;
      await flushPromises();
      await nextTick();

      expect(wrapper.vm.loading_preview).toBe(false);

      getElementByIdSpy.mockRestore();
    });
  });
});
