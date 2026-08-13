import { render, cleanup } from '@testing-library/vue';
import { createDefaultMocks } from 'tests/test-helpers';
import ApolloInputFile from '@/components/lib/ApolloInputFile.vue';

describe('ApolloInputFile.vue', () => {
  let mocksOpts;

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.resetAllMocks();

    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe('rendering', () => {
    it('renders xpl-input with type="file"', async () => {
      const { container } = render(ApolloInputFile, {
        props: {},
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();
      expect(xplInput).toHaveProperty('type', 'file');
    });

    it('passes accept prop to xpl-input', async () => {
      const { container } = render(ApolloInputFile, {
        props: {
          accept: 'image/*',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();
      expect(xplInput).toHaveProperty('accept', 'image/*');
    });

    it('passes disabled prop to xpl-input', async () => {
      const { container } = render(ApolloInputFile, {
        props: {
          disabled: true,
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();
      expect(xplInput).toHaveProperty('disabled', true);
    });
  });

  describe('event handling', () => {
    it('calls httpRequest and onChange when xpl-input fires valueChange', async () => {
      const mockHttpRequest = jest.fn();
      const mockOnChange = jest.fn();
      const data = {
        key: 'test',
      };

      const { container } = render(ApolloInputFile, {
        props: {
          httpRequest: mockHttpRequest,
          onChange: mockOnChange,
          data,
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();

      // xpl-input forwards file payload on valueChange (inner inputChange is not emitted on host)
      const mockFile = new File(['test'], 'test.txt', { type: 'text/plain' });
      const valueChangeEvent = new CustomEvent('valueChange', {
        detail: { type: 'file', value: [mockFile] },
      });
      xplInput.dispatchEvent(valueChangeEvent);

      // Component transforms to { file } format (single file when multiple=false)
      expect(mockHttpRequest).toHaveBeenCalledWith({ file: mockFile, data });
      expect(mockOnChange).toHaveBeenCalledWith({ file: mockFile, data });
    });

    it('passes array of files when multiple is true', async () => {
      const mockHttpRequest = jest.fn();

      const { container } = render(ApolloInputFile, {
        props: {
          httpRequest: mockHttpRequest,
          multiple: true,
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');

      const mockFiles = [
        new File(['test1'], 'test1.txt', { type: 'text/plain' }),
        new File(['test2'], 'test2.txt', { type: 'text/plain' }),
      ];
      const valueChangeEvent = new CustomEvent('valueChange', {
        detail: { type: 'file', value: mockFiles },
      });
      xplInput.dispatchEvent(valueChangeEvent);

      // When multiple=true, file contains the array
      expect(mockHttpRequest).toHaveBeenCalledWith({ file: mockFiles });
    });
  });
});
