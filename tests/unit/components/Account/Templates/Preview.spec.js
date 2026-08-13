import { mount } from '@vue/test-utils';
import Preview from '@/components/Account/Templates/Preview.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosDelete,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const TEMPLATE_DELETE_ROUTE = 'template-emails/123';
const TEMPLATE_PREVIEW_ROUTE = 'templates/preview';

const createTemplate = (overrides = {}) => ({
  id: 123,
  name: 'Test Template',
  type: 'full',
  body: '{"tagName":"mjml","children":[{"tagName":"mj-body","children":[]}]}',
  ...overrides,
});

describe('Preview.vue - deleteTemplate', () => {
  let wrapper;
  let mockMessage;

  beforeEach(() => {
    jest.clearAllMocks();

    setupIntegrationsAuthAxiosPost({
      [TEMPLATE_PREVIEW_ROUTE]: {
        html: '<html><body>Preview content</body></html>',
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    if (wrapper) {
      wrapper.unmount();
    }
  });

  it('deletes a template and shows success message', async () => {
    setupIntegrationsAuthAxiosDelete({
      [TEMPLATE_DELETE_ROUTE]: {
        message: 'Template deleted successfully.',
      },
    });

    const template = createTemplate();
    const mocksOpts = createDefaultMocks();
    mockMessage = mocksOpts.mocks.$message;

    wrapper = mount(Preview, {
      props: {
        template,
      },
      ...mocksOpts,
    });

    await flushPromises();

    await wrapper.vm.deleteTemplate();
    await flushPromises();

    expect(authAxios.delete).toHaveBeenCalledWith(TEMPLATE_DELETE_ROUTE);
    expect(mockMessage).toHaveBeenCalledWith({
      type: 'success',
      message: 'Template deleted successfully.',
    });
  });

  it('handles deletion error and shows error message', async () => {
    const errorMessage = 'Failed to delete template';

    jest.mocked(authAxios.delete).mockRejectedValueOnce(errorMessage);

    const template = createTemplate();
    const mocksOpts = createDefaultMocks();
    mockMessage = mocksOpts.mocks.$message;

    wrapper = mount(Preview, {
      props: {
        template,
      },
      ...mocksOpts,
    });

    await flushPromises();

    await wrapper.vm.deleteTemplate();
    await flushPromises();

    expect(authAxios.delete).toHaveBeenCalledWith(TEMPLATE_DELETE_ROUTE);
    expect(mockMessage).toHaveBeenCalledWith({
      type: 'error',
      message: errorMessage,
    });
  });

  it('deletes a rich-type template', async () => {
    setupIntegrationsAuthAxiosDelete({
      'template-emails/456': {
        message: 'Rich template deleted.',
      },
    });

    const richTemplate = createTemplate({
      id: 456,
      type: 'rich',
      body: '<p>Rich HTML content</p>',
    });

    const mocksOpts = createDefaultMocks();
    mockMessage = mocksOpts.mocks.$message;

    wrapper = mount(Preview, {
      props: {
        template: richTemplate,
      },
      ...mocksOpts,
    });

    await flushPromises();

    await wrapper.vm.deleteTemplate();
    await flushPromises();

    expect(authAxios.delete).toHaveBeenCalledWith('template-emails/456');
    expect(mockMessage).toHaveBeenCalledWith({
      type: 'success',
      message: 'Rich template deleted.',
    });
  });
});
