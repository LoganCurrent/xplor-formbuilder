import { render, fireEvent, screen } from '@testing-library/vue';
import EditEmail from '@/components/ScheduledItems/EditEmail.vue';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/api', () => ({
  getListsForEmailsV2: jest.fn().mockResolvedValue({
    lists: [],
  }),
  getEmailEditorSections: jest.fn().mockResolvedValue({
    sections: [],
  }),
  getEmail: jest.fn().mockResolvedValue({
    email: {
      id: '123',
      name: 'Test Email',
      updated_at: '2024-01-01',
      type: 'rich',
      body: {
        children: [
          {},
          {
            children: [
              {
                children: [
                  {
                    attributes: {
                      'css-class': 'bb-footer',
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
      subject: 'Test Subject',
      recipients: [],
      exclusions: [],
      recipients_lists: [],
      exclusions_lists: [],
      pre_header: '',
      from_name: '',
      from_address: '',
      replyto_address: '',
    },
  }),
}));

describe('FormComponent', () => {
  const mockElement = {
    remove: jest.fn(),
    classList: {
      contains: jest.fn(),
    },
  };

  beforeAll(() => {
    // Mock DOM methods
    document.getElementsByClassName = jest.fn().mockReturnValue([]);
    document.removeEventListener = jest.fn();
    document.addEventListener = jest.fn();
    document.querySelector = jest.fn().mockReturnValue(mockElement);
    document.querySelectorAll = jest.fn().mockReturnValue([]);

    // Mock window methods
    window.getSelection = jest.fn().mockReturnValue({
      removeAllRanges: jest.fn(),
      addRange: jest.fn(),
    });
  });

  const renderComponent = () => {
    render(EditEmail, {
      ...createDefaultMocks(),
      props: {
        emailId: '123',
        scheduledEmail: { name: 'Test Email', type: 'full' },
        campaignItem: { name: 'Test Campaign', type: 'email' },
      },
    });
  };

  it('should not trim spaces (behavior with .trim removed)', async () => {
    renderComponent();

    const input = await screen.findByRole('textbox');
    expect(input).toBeInTheDocument();
    fireEvent.input(input, {
      target: { value: '  Test User  ' },
    });
    expect(input.value).toBe('  Test User  ');
  });

  describe('sanitizeMjImageHrefs', () => {
    const sanitizeWithContext = (node) => {
      const ctx = {};
      ctx.sanitizeMjImageHrefs =
        EditEmail.methods.sanitizeMjImageHrefs.bind(ctx);
      ctx.sanitizeMjImageHrefs(node);
    };

    it('removes href when mj-image href is null', () => {
      const tree = {
        tagName: 'mj-image',
        attributes: {
          href: null,
        },
      };

      sanitizeWithContext(tree);

      expect(tree.attributes).not.toHaveProperty('href');
    });

    it('removes href when mj-image href is blank or "null"', () => {
      const tree = {
        tagName: 'mj-wrapper',
        children: [
          {
            tagName: 'mj-image',
            attributes: { href: '   ' },
          },
          {
            tagName: 'mj-image',
            attributes: { href: 'null' },
          },
          {
            tagName: 'mj-image',
            attributes: { href: 'NULL' },
          },
        ],
      };

      sanitizeWithContext(tree);

      tree.children.forEach((child) => {
        expect(child.attributes).not.toHaveProperty('href');
      });
    });

    it('preserves valid image href values', () => {
      const tree = {
        tagName: 'mj-image',
        attributes: {
          href: 'https://brandbot.com/page',
        },
      };

      sanitizeWithContext(tree);

      expect(tree.attributes.href).toBe('https://brandbot.com/page');
    });

    it('sanitizes recursively only for mj-image nodes', () => {
      const tree = {
        tagName: 'mj-section',
        attributes: { href: 'null' },
        children: [
          {
            tagName: 'mj-column',
            children: [
              {
                tagName: 'mj-image',
                attributes: { href: 'null' },
              },
            ],
          },
        ],
      };

      sanitizeWithContext(tree);

      expect(tree.attributes.href).toBe('null');
      expect(tree.children[0].children[0].attributes).not.toHaveProperty(
        'href'
      );
    });
  });
});
