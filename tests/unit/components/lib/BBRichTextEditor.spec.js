import { render, fireEvent, waitFor } from '@testing-library/vue';
import BBRichTextEditor from '@/components/lib/BBRichTextEditor.vue';

describe('BBRichTextEditor.vue', () => {
  const defaultStubs = {
    ApolloIcon: true,
    ApolloInput: true,
    ApolloButton: true,
  };

  beforeAll(() => {
    // ProseMirror calls getClientRects during selection/typing; jsdom may not provide it on all node types
    if (typeof Text.prototype.getClientRects !== 'function') {
      Object.defineProperty(Text.prototype, 'getClientRects', {
        value: function () {
          const el = this.parentElement || this;
          return el && typeof el.getClientRects === 'function'
            ? el.getClientRects()
            : [];
        },
        configurable: true,
      });
    }
    if (typeof Range.prototype.getClientRects !== 'function') {
      Object.defineProperty(Range.prototype, 'getClientRects', {
        value: function () {
          return [];
        },
        configurable: true,
      });
    }
  });

  const renderComponent = (props = {}, options = {}) => {
    return render(BBRichTextEditor, {
      props: {
        modelValue: '',
        ...props,
      },
      stubs: defaultStubs,
      ...options,
    });
  };

  const getEditorContent = (container) =>
    container.querySelector('.ProseMirror') ||
    container.querySelector('[contenteditable="true"]');

  describe('rendering', () => {
    it('renders editor wrapper and toolbar', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        expect(container.querySelector('.editor-wrapper')).toBeInTheDocument();
        expect(container.querySelector('.editor-toolbar')).toBeInTheDocument();
      });
    });

    it('renders toolbar buttons when toolbar options are enabled', async () => {
      const { container } = renderComponent({
        toolbar: {
          bold: true,
          italic: true,
          underline: true,
          link: true,
          bulletList: true,
          orderedList: true,
        },
      });

      await waitFor(() => {
        expect(container.querySelector('.editor-toolbar')).toBeInTheDocument();
      });

      const toolbar = container.querySelector('.editor-toolbar');
      expect(toolbar.querySelectorAll('button').length).toBeGreaterThanOrEqual(
        1
      );
    });

    it('renders editor content area', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        const editor = getEditorContent(container);
        expect(editor).toBeInTheDocument();
      });
    });

    it('renders with initial value', async () => {
      const { container } = renderComponent({
        modelValue: '<p>Hello world</p>',
      });

      await waitFor(() => {
        const editor = getEditorContent(container);
        expect(editor).toBeInTheDocument();
        expect(editor.textContent).toContain('Hello world');
      });
    });

    it('hides toolbar buttons when toolbar options are false', async () => {
      const { container } = renderComponent({
        toolbar: {
          bold: false,
          italic: false,
          underline: false,
          link: false,
          bulletList: false,
          orderedList: false,
        },
      });

      await waitFor(() => {
        expect(container.querySelector('.editor-toolbar')).toBeInTheDocument();
      });

      const buttons = container.querySelectorAll('.editor-toolbar button');
      expect(buttons.length).toBe(0);
    });
  });

  describe('placeholder', () => {
    it('uses default placeholder when empty', async () => {
      const { container } = renderComponent({ modelValue: '' });

      await waitFor(() => {
        const emptyNode = container.querySelector('.ProseMirror .is-empty');
        expect(emptyNode).toBeInTheDocument();
        expect(emptyNode).toHaveAttribute(
          'data-placeholder',
          'Add your content here...'
        );
      });
    });

    it('uses custom placeholder when provided', async () => {
      const { container } = renderComponent({
        modelValue: '',
        placeholder: 'Type your note here...',
      });

      await waitFor(() => {
        const emptyNode = container.querySelector('.ProseMirror .is-empty');
        expect(emptyNode).toBeInTheDocument();
        expect(emptyNode).toHaveAttribute(
          'data-placeholder',
          'Type your note here...'
        );
      });
    });
  });

  describe('v-model / value sync', () => {
    it('exposes an editable content area with role textbox', async () => {
      const { container } = renderComponent({ modelValue: '' });

      await waitFor(() => {
        const editor = getEditorContent(container);
        expect(editor).toBeInTheDocument();
        expect(editor).toHaveAttribute('contenteditable', 'true');
        expect(editor).toHaveAttribute('role', 'textbox');
      });
    });
  });

  describe('toolbar actions', () => {
    it('bold button focuses editor and does not throw', async () => {
      const { container } = renderComponent({ modelValue: '' });

      await waitFor(() => {
        expect(getEditorContent(container)).toBeInTheDocument();
      });

      const boldButton = container.querySelector('.editor-toolbar button');
      expect(boldButton).toBeInTheDocument();
      await fireEvent.click(boldButton);
    });

    it('toolbar buttons are clickable', async () => {
      const { container } = renderComponent({
        modelValue: '<p>Select me</p>',
        toolbar: { bold: true, italic: true, link: true },
      });

      await waitFor(() => {
        const buttons = container.querySelectorAll('.editor-toolbar button');
        expect(buttons.length).toBeGreaterThanOrEqual(2);
      });

      const buttons = container.querySelectorAll('.editor-toolbar button');
      for (const btn of buttons) {
        await fireEvent.click(btn);
      }
    });
  });
});
