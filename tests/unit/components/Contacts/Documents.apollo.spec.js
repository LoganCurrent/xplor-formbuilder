import { render, screen, waitFor } from '@testing-library/vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosDelete,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import Documents from '@/components/Contacts/Documents.vue';

jest.mock('@/api/AuthAxios');

describe('Documents.vue pagination tests', () => {
  let wrapper;

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/assets/contact/*': {
        documents: {
          data: [
            {
              id: 1,
              type: 'pdf',
              name: 'test-document.pdf',
              created_at: '2024-01-15 10:00:00',
            },
          ],
          total: 15,
          per_page: 10,
          current_page: 1,
        },
      },
    });
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
    resetIntegrationsAuthAxiosMocks();
  });

  const renderComponent = ({ featureFlagsOverrides = {} } = {}) => {
    wrapper = render(Documents, {
      propsData: {
        contactId: '123',
      },
      ...createDefaultMocks({
        featureFlags: { ...featureFlagsOverrides },
      }),
    });
    return wrapper;
  };

  it('should render xpl-pagination', async () => {
    renderComponent();

    await flushPromises();

    // First verify the document table is rendered
    expect(screen.getByText('test-document.pdf')).toBeInTheDocument();

    await waitFor(() => {
      // Find the pagination container
      const xplPagination = document.querySelector('.xpl-pagination__pager');
      expect(xplPagination).toBeInTheDocument();
    });
  });
});

describe('Documents.vue integrations API coverage', () => {
  let wrapper;
  let mocksOpts;

  const mountComponent = () => {
    mocksOpts = createDefaultMocks();
    mocksOpts.mocks.$confirm = jest.fn().mockResolvedValue();
    window.open = jest.fn();

    wrapper = mount(Documents, {
      propsData: { contactId: '123' },
      ...mocksOpts,
      stubs: ['BrandbotTable', 'ApolloPagination', 'ApolloInputFile'],
    });

    return wrapper;
  };

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/assets/contact/*': {
        documents: {
          data: [{ id: 1, type: 'pdf', name: 'test-document.pdf' }],
          total: 1,
          per_page: 10,
          current_page: 1,
        },
      },
    });
  });

  afterEach(() => {
    wrapper?.unmount();
    resetIntegrationsAuthAxiosMocks();
  });

  it('uploads a contact document via authAxios', async () => {
    setupIntegrationsAuthAxiosPost({
      'accounts/assets/contact/upload': { message: 'Uploaded' },
    });

    mountComponent();
    await flushPromises();

    await wrapper.vm.uploadFile({
      file: new File(['pdf'], 'test.pdf', { type: 'application/pdf' }),
    });
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      'accounts/assets/contact/upload',
      expect.any(FormData)
    );
  });

  it('opens a contact document via authAxios', async () => {
    setupIntegrationsAuthAxiosPost({
      'accounts/assets/contact/document': {
        url: 'https://example.com/doc.pdf',
      },
    });

    mountComponent();
    await flushPromises();

    await wrapper.vm.openContactDoc({ id: 1, name: 'test-document.pdf' });
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      'accounts/assets/contact/document',
      { contact_id: '123', document_id: 1 }
    );
    expect(window.open).toHaveBeenCalledWith('https://example.com/doc.pdf');
  });

  it('deletes a contact document via authAxios', async () => {
    setupIntegrationsAuthAxiosDelete({
      'accounts/assets/contact/*/document/*': { message: 'Deleted' },
    });

    mountComponent();
    await flushPromises();

    await wrapper.vm.deleteContactDoc({ id: 1, name: 'test-document.pdf' });
    await flushPromises();

    expect(authAxios.delete).toHaveBeenCalledWith(
      'accounts/assets/contact/123/document/1'
    );
  });
});
