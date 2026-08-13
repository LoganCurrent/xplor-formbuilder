import { mount } from '@vue/test-utils';
import SelectionBlock from '@/components/ScheduledItems/SelectionBlock.vue';
import EventBus from '@/event-bus';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import authAxios from '@/api/AuthAxios';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('SelectionBlock.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
    resetIntegrationsAuthAxiosMocks();
    jest.spyOn(EventBus, '$emit');
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const createWrapper = (props = {}) => {
    const defaultProps = {
      currentSection: { uuid: 'section-uuid-123' },
      editingFooter: false,
    };

    return mount(SelectionBlock, {
      ...mocksOpts,
      propsData: {
        ...defaultProps,
        ...props,
      },
    });
  };

  describe('getBlocksForSection API coverage', () => {
    it('fetches blocks for section on mount and displays them', async () => {
      const mockBlocks = [
        {
          uuid: 'block-1',
          name: 'Text Block',
          body: '{"type":"text","content":"Sample"}',
        },
        {
          uuid: 'block-2',
          name: 'Image Block',
          body: '{"type":"image","url":"https://example.com/img.jpg"}',
        },
        {
          uuid: 'block-3',
          name: 'Button Block',
          body: '{"type":"button","label":"Click Me"}',
        },
      ];

      setupIntegrationsAuthAxiosGet({
        'emails/editor/sections/section-uuid-123/blocks': {
          blocks: mockBlocks,
        },
      });

      const wrapper = createWrapper();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        'emails/editor/sections/section-uuid-123/blocks'
      );

      expect(wrapper.vm.blocks).toEqual(mockBlocks);
      expect(wrapper.findAll('.block')).toHaveLength(3);
    });

    it('handles different section UUIDs', async () => {
      setupIntegrationsAuthAxiosGet({
        'emails/editor/sections/12345678-1234-5678-1234-567812345678/blocks': {
          blocks: [
            {
              uuid: 'block-uuid',
              name: 'Custom Block',
              body: '{"type":"custom"}',
            },
          ],
        },
      });

      const wrapper = createWrapper({
        currentSection: { uuid: '12345678-1234-5678-1234-567812345678' },
      });
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        'emails/editor/sections/12345678-1234-5678-1234-567812345678/blocks'
      );

      expect(wrapper.vm.blocks).toHaveLength(1);
    });

    it('handles empty blocks array', async () => {
      setupIntegrationsAuthAxiosGet({
        'emails/editor/sections/empty-section/blocks': {
          blocks: [],
        },
      });

      const wrapper = createWrapper({
        currentSection: { uuid: 'empty-section' },
      });
      await flushPromises();

      expect(wrapper.vm.blocks).toEqual([]);
      expect(wrapper.findAll('.block')).toHaveLength(0);
    });

    it('handles error when fetching blocks', async () => {
      jest.mocked(authAxios.get).mockRejectedValueOnce('Failed to load blocks');

      const wrapper = createWrapper();
      await flushPromises();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: 'Failed to load blocks',
      });

      expect(wrapper.vm.blocks).toEqual([]);
    });

    it('renders correct image URLs for blocks', async () => {
      setupIntegrationsAuthAxiosGet({
        'emails/editor/sections/section-uuid-123/blocks': {
          blocks: [
            {
              uuid: 'block-1',
              name: 'Hero Banner',
              body: '{"type":"hero"}',
            },
            {
              uuid: 'block-2',
              name: 'Two Columns',
              body: '{"type":"columns"}',
            },
          ],
        },
      });

      const wrapper = createWrapper();
      await flushPromises();

      const images = wrapper.findAll('.block img');
      expect(images[0].attributes('src')).toBe(
        'https://assets.brandbot.com/public/emails/blocks/hero-banner.png'
      );
      expect(images[1].attributes('src')).toBe(
        'https://assets.brandbot.com/public/emails/blocks/two-columns.png'
      );
    });
  });

  describe('component behavior', () => {
    beforeEach(() => {
      setupIntegrationsAuthAxiosGet({
        'emails/editor/sections/section-uuid-123/blocks': {
          blocks: [],
        },
      });
    });

    it('closes selection block when go back is clicked', async () => {
      const wrapper = createWrapper();
      await flushPromises();

      const backButton = wrapper.find('.btn-close-wrapper');
      await backButton.trigger('click');

      expect(EventBus.$emit).toHaveBeenCalledWith('selection_block.close');
    });

    it('renders with editingFooter prop', async () => {
      const wrapper = createWrapper({ editingFooter: true });
      await flushPromises();

      expect(wrapper.vm.editingFooter).toBe(true);
    });
  });
});
