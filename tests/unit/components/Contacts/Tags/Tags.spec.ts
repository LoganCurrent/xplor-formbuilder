import Tags from '@/components/Contacts/Tags/Tags.vue';
import authAxios from '@/api/AuthAxios';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';
import EventBus from '@/event-bus';

jest.mock('@/api/AuthAxios');

let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

describe('Tags.vue - contacts.legacy.api integration', () => {
  let wrapper;
  let mocksOpts;

  const mockTags = [
    { id: 1, name: 'VIP', type: 'custom', uuid: 'tag-uuid-1' },
    { id: 2, name: 'Premium', type: 'custom', uuid: 'tag-uuid-2' },
    { id: 3, name: 'Gold Member', type: 'custom', uuid: 'tag-uuid-3' },
  ];

  const mockTagsResponse = {
    tags: mockTags,
  };

  const createWrapper = () => {
    return mount(Tags, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          'apollo-icon': true,
          'bb-loader': true,
        },
      },
    });
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'tags?type=custom': mockTagsResponse,
    });
    mocksOpts = createDefaultMocks({
      getters: { currentTimezone: 'America/Chicago' },
    });
    mockStore = mocksOpts.mocks.$store;
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
    }
    jest.resetAllMocks();
    resetIntegrationsAuthAxiosMocks();
  });

  describe('Component mount - getCustomTags API call', () => {
    it('should call getCustomTags API when component mounts', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      expect(authAxios.get).toHaveBeenCalledWith('tags?type=custom');
    });

    it('should load and display tags after API call succeeds', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      expect(wrapper.vm.tags).toEqual(mockTags);
      expect(wrapper.vm.loaded).toBe(true);

      // Verify all tags are rendered
      const tagElements = wrapper.findAll('.tag');
      expect(tagElements).toHaveLength(3);
      expect(tagElements[0].text()).toBe('VIP');
      expect(tagElements[1].text()).toBe('Premium');
      expect(tagElements[2].text()).toBe('Gold Member');
    });

    it('should show loading state before API call completes', async () => {
      wrapper = createWrapper();

      // Before flush, should be in loading state
      expect(wrapper.vm.loaded).toBe(false);

      await flushPromises();
      await nextTick();

      // After flush, should be loaded
      expect(wrapper.vm.loaded).toBe(true);
    });
  });

  describe('User searches for tags', () => {
    beforeEach(async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();
    });

    it('should filter tags when user types in search box', async () => {
      const searchInput = wrapper.find('input[type="search"]');
      await searchInput.setValue('gold');
      await nextTick();

      const visibleTags = wrapper.findAll('.tag');
      expect(visibleTags).toHaveLength(1);
      expect(visibleTags[0].text()).toBe('Gold Member');
    });

    it('should show all tags when search is cleared', async () => {
      const searchInput = wrapper.find('input[type="search"]');

      // Type search query
      await searchInput.setValue('VIP');
      await nextTick();
      expect(wrapper.findAll('.tag')).toHaveLength(1);

      // Clear search
      await searchInput.setValue('');
      await nextTick();
      expect(wrapper.findAll('.tag')).toHaveLength(3);
    });

    it('should perform case-insensitive search', async () => {
      const searchInput = wrapper.find('input[type="search"]');
      await searchInput.setValue('PREMIUM');
      await nextTick();

      const visibleTags = wrapper.findAll('.tag');
      expect(visibleTags).toHaveLength(1);
      expect(visibleTags[0].text()).toBe('Premium');
    });

    it('should show no tags when search has no matches', async () => {
      const searchInput = wrapper.find('input[type="search"]');
      await searchInput.setValue('nonexistent');
      await nextTick();

      const visibleTags = wrapper.findAll('.tag');
      expect(visibleTags).toHaveLength(0);
    });
  });

  describe('User selects and manages tags', () => {
    beforeEach(async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();
    });

    it('should select a tag when user clicks on it', async () => {
      const firstTag = wrapper.findAll('.tag')[0];
      await firstTag.trigger('click');
      await nextTick();

      expect(wrapper.vm.selectedTag).toEqual(mockTags[0]);

      // Verify selected tag is shown
      const selectedTagPill = wrapper.find('.selected-tags .pill');
      expect(selectedTagPill.exists()).toBe(true);
      expect(selectedTagPill.text()).toContain('VIP');
    });

    it('should remove selected tag when user clicks remove icon', async () => {
      // Select a tag first
      const firstTag = wrapper.findAll('.tag')[0];
      await firstTag.trigger('click');
      await nextTick();
      expect(wrapper.vm.selectedTag).not.toBeNull();

      // Remove the tag
      const removeIcon = wrapper.find('.selected-tags apollo-icon-stub');
      await removeIcon.trigger('click');
      await nextTick();

      expect(wrapper.vm.selectedTag).toBeNull();
    });

    it('should only allow one tag to be selected at a time', async () => {
      const tags = wrapper.findAll('.tag');

      // Select first tag
      await tags[0].trigger('click');
      await nextTick();
      expect(wrapper.vm.selectedTag).toEqual(mockTags[0]);

      // Try to select second tag - should not replace first
      await tags[1].trigger('click');
      await nextTick();
      expect(wrapper.vm.selectedTag).toEqual(mockTags[0]); // Still first tag
    });
  });

  describe('User saves or closes modal', () => {
    beforeEach(async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();
    });

    it('should emit close event with selected tag when user clicks Add', async () => {
      const emitSpy = jest.spyOn(EventBus, '$emit');

      // Select a tag
      const firstTag = wrapper.findAll('.tag')[0];
      await firstTag.trigger('click');
      await nextTick();

      // Click Add button
      const addButton = wrapper.find('button[type="submit"]');
      await addButton.trigger('click');
      await nextTick();

      expect(emitSpy).toHaveBeenCalledWith(
        'contact_details.tags.close',
        mockTags[0]
      );
    });

    it('should emit close event without tag when user closes modal', async () => {
      const emitSpy = jest.spyOn(EventBus, '$emit');

      const closeIcon = wrapper.find('.modal-header apollo-icon-stub');
      await closeIcon.trigger('click');
      await nextTick();

      expect(emitSpy).toHaveBeenCalledWith('contact_details.tags.close');
    });
  });

  describe('Computed properties', () => {
    beforeEach(async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();
    });

    it('should return all tags when query is empty', () => {
      wrapper.vm.query = '';
      expect(wrapper.vm.tagsFiltered).toEqual(mockTags);
    });

    it('should return filtered tags when query is set', () => {
      wrapper.vm.query = 'Premium';
      expect(wrapper.vm.tagsFiltered).toEqual([mockTags[1]]);
    });
  });
});
