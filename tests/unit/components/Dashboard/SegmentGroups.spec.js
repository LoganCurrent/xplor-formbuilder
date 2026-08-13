import authAxios from '@/api/AuthAxios';
import AddSegmentGroupCard from '@/components/Dashboard/SegmentGroups/AddSegmentGroupCard.vue';
import SegmentGroups from '@/components/Dashboard/SegmentGroups/SegmentGroups.vue';
import SegmentGroupSidebar from '@/components/Dashboard/SegmentGroups/SegmentGroupSidebar.vue';
import EmptySegments from '@/components/Dashboard/SegmentGroups/EmptySegments.vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks, findWrapperMatching } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPut,
  setupIntegrationsAuthAxiosPatch,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('SegmentGroups.vue', () => {
  let wrapper;
  let mocksOpts;
  let stubs;

  const mockGroups = [
    {
      id: 'group1',
      uuid: 'uuid1',
      name: 'Group 1',
      all: 100,
      type: 'segment',
      is_key_tag: true,
    },
    {
      id: 'group2',
      uuid: 'uuid2',
      name: 'Group 2',
      all: 200,
      type: 'segment',
      is_key_tag: true,
    },
    {
      id: 'group3',
      uuid: 'uuid3',
      name: 'Group 3',
      all: 300,
      type: 'segment',
      is_key_tag: true,
    },
    {
      id: 'group4',
      uuid: 'uuid4',
      name: 'Group 4',
      all: 400,
      type: 'segment',
      is_key_tag: true,
    },
    {
      id: 'group5',
      uuid: 'uuid5',
      name: 'Group 5',
      all: 500,
      type: 'segment',
      is_key_tag: true,
    },
    {
      id: 'group6',
      uuid: 'uuid6',
      name: 'Group 6',
      all: 600,
      type: 'segment',
      is_key_tag: true,
    },
  ];

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'contacts/lists/list-groups-v2': { list_groups: mockGroups },
      'contacts/lists/': { contact_lists: [] },
      tags: { tags: [] },
    });
    setupIntegrationsAuthAxiosPut({
      'contacts/lists/list-groups-order': { message: 'Updated' },
    });
    setupIntegrationsAuthAxiosPatch({
      'tags/update-dashboard-visibility': { message: 'Updated' },
    });

    mocksOpts = createDefaultMocks();

    stubs = {
      AddSegmentGroupCard: true,
      SegmentGroupSidebar: true,
      Segments: true,
      EmptySegments: true,
      Dropdown: true,
      SortableList: {
        template: '<div class="segment-groups-draggable"><slot></slot></div>',
      },
      SegmentGroupCard: {
        template: '<div class="segment-group-card"></div>',
      },
    };
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();

    if (wrapper) {
      wrapper.unmount();
    }
  });

  const createWrapper = () => {
    wrapper = mount(SegmentGroups, {
      ...mocksOpts,
      stubs,
    });

    return wrapper;
  };

  it('fetches list groups on mount', async () => {
    createWrapper();
    expect(authAxios.get).toHaveBeenCalledWith('contacts/lists/list-groups-v2');
    await flushPromises();
    expect(wrapper.vm.listGroups).toEqual(mockGroups);
    expect(wrapper.vm.activeGroupId).toBe('group1');
  });

  it('shows carousel when list groups are loaded', async () => {
    createWrapper();
    await flushPromises();
    wrapper.setData({ loading: false });
    expect(wrapper.find('.segment-groups-carousel').exists()).toBe(true);
    expect(wrapper.find('.loading-container').exists()).toBe(false);
  });

  it('shows EmptySegments component when there are no groups', async () => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'contacts/lists/list-groups-v2': { list_groups: [] },
      'contacts/lists/': { contact_lists: [] },
      tags: { tags: [] },
    });
    createWrapper();

    await flushPromises();
    expect(wrapper.findComponent(EmptySegments).exists()).toBe(true);
  });

  it('shows correct number of visible cards', async () => {
    createWrapper();
    await flushPromises();
    expect(wrapper.vm.visibleCards.length).toBe(5);
    expect(wrapper.vm.visibleCards[0].id).toBe('group1');
  });

  it('shows left navigation button when not on first page', async () => {
    createWrapper();
    await flushPromises();
    wrapper.setData({ currentSlide: 1 });

    expect(wrapper.vm.showLeftButton).toBe(true);
    expect(wrapper.findAll('button').at(0).exists()).toBe(true);
  });

  it('navigates to previous slide when prevSlide is called', async () => {
    createWrapper();
    await flushPromises();
    wrapper.setData({ currentSlide: 1 });
    wrapper.vm.prevSlide();

    expect(wrapper.vm.currentSlide).toBe(0);
  });

  it('navigates to next slide when nextSlide is called', async () => {
    createWrapper();
    await flushPromises();
    wrapper.vm.nextSlide();

    expect(wrapper.vm.currentSlide).toBe(1);
  });

  it('updates active group when handleGroupClick is called', async () => {
    createWrapper();
    await flushPromises();
    wrapper.vm.handleGroupClick('group3');

    expect(wrapper.vm.activeGroupId).toBe('group3');
  });

  it('updates group order when onDragEnd is called', async () => {
    createWrapper();
    await flushPromises();
    expect(wrapper.vm.listGroups[0].id).toBe('group1');
    expect(wrapper.vm.listGroups[1].id).toBe('group2');
    expect(wrapper.vm.listGroups[2].id).toBe('group3');

    const evt = { oldIndex: 0, newIndex: 2 };
    wrapper.vm.onDragEnd(evt);

    expect(authAxios.put).toHaveBeenCalledWith(
      'contacts/lists/list-groups-order',
      {
        order: {
          uuid1: 3,
          uuid2: 1,
          uuid3: 2,
          uuid4: 4,
          uuid5: 5,
          uuid6: 6,
        },
      }
    );
  });

  describe('Removing segment group', () => {
    const createWrapperAndWait = async () => {
      const result = createWrapper();
      if (!result?.vm) return result;
      await flushPromises();
      await nextTick();
      return result;
    };

    beforeEach(() => {
      jest.clearAllMocks();
      resetIntegrationsAuthAxiosMocks();
      setupIntegrationsAuthAxiosGet({
        'contacts/lists/list-groups-v2': { list_groups: mockGroups },
        'contacts/lists/': { contact_lists: [] },
        tags: { tags: [] },
      });
      setupIntegrationsAuthAxiosPut({
        'contacts/lists/list-groups-order': { message: 'Updated' },
      });
      setupIntegrationsAuthAxiosPatch({
        'tags/update-dashboard-visibility': { message: 'Updated' },
      });
    });

    it('should fetch segment groups on mount', async () => {
      createWrapper();
      expect(authAxios.get).toHaveBeenCalledWith(
        'contacts/lists/list-groups-v2'
      );

      await flushPromises();

      expect(wrapper.vm.listGroups).toEqual(mockGroups);
      expect(wrapper.vm.loading).toBe(false);
    });

    it('should navigate through slides when clicking the navigation buttons', async () => {
      await createWrapperAndWait();

      expect(wrapper.vm.currentSlide).toBe(0);
      const rightButton = wrapper.find('button.chevron-button:last-child');
      await rightButton.trigger('click');

      expect(wrapper.vm.currentSlide).toBe(1);

      const leftButton = wrapper.find('button.chevron-button:first-child');
      await leftButton.trigger('click');

      expect(wrapper.vm.currentSlide).toBe(0);
    });

    it('should not allow navigating beyond the available slides', async () => {
      resetIntegrationsAuthAxiosMocks();
      setupIntegrationsAuthAxiosGet({
        'contacts/lists/list-groups-v2': {
          list_groups: mockGroups.slice(0, 2),
        },
        'contacts/lists/': { contact_lists: [] },
        tags: { tags: [] },
      });
      await createWrapperAndWait();

      expect(wrapper.vm.showLeftButton).toBe(false);
      expect(wrapper.vm.showRightButton).toBe(false);

      await wrapper.vm.nextSlide();
      expect(wrapper.vm.currentSlide).toBe(0);
      await wrapper.vm.prevSlide();
      expect(wrapper.vm.currentSlide).toBe(0);
    });

    it('should open the sidebar when the AddSegmentGroupCard emits openSegmentGroupSidebar event', async () => {
      stubs.AddSegmentGroupCard = false;

      resetIntegrationsAuthAxiosMocks();
      setupIntegrationsAuthAxiosGet({
        'contacts/lists/list-groups-v2': {
          list_groups: mockGroups.slice(0, 4),
        },
        'contacts/lists/': { contact_lists: [] },
        tags: { tags: [] },
      });
      await createWrapperAndWait();

      await flushPromises();
      wrapper.setData({ loading: false });
      await nextTick();

      expect(wrapper.vm.showSidebar).toBe(false);
      expect(wrapper.findComponent(SegmentGroupSidebar).exists()).toBe(false);

      const addCard = wrapper.findComponent(AddSegmentGroupCard);
      expect(addCard.exists()).toBe(true);
      await addCard.trigger('click');
      await nextTick();

      expect(wrapper.vm.showSidebar).toBe(true);
      expect(wrapper.findComponent(SegmentGroupSidebar).exists()).toBe(true);
    });

    it('should show the header with title', async () => {
      await createWrapperAndWait();

      const header = wrapper.find('.segment-groups-header');
      expect(header.exists()).toBe(true);
      expect(header.text()).toContain('Key segment groups');

      expect(header.find('.line').exists()).toBe(true);
    });

    it('does not render the Today button', async () => {
      await createWrapperAndWait();
      await flushPromises();

      const todayButton = findWrapperMatching(
        wrapper.findAll('button'),
        (btn) => btn.text().includes('Today')
      );

      expect(todayButton).toBeUndefined();
    });

    it('should close the sidebar when onClose is called', async () => {
      await createWrapperAndWait();

      wrapper.vm.showSidebar = true;
      await nextTick();

      expect(wrapper.findComponent(SegmentGroupSidebar).exists()).toBe(true);

      const sidebar = wrapper.findComponent(SegmentGroupSidebar);
      const onCloseFunction = sidebar.props('onClose');

      onCloseFunction();
      await nextTick();

      expect(wrapper.vm.showSidebar).toBe(false);
      expect(wrapper.findComponent(SegmentGroupSidebar).exists()).toBe(false);
    });

    it('should open the dropdown menu when ellipsis button is clicked', async () => {
      stubs.Dropdown = false;
      mocksOpts.mocks.$store.getters.isHQ = false;

      const wrapper = await createWrapperAndWait();

      const ellipsisButton = wrapper.find('[data-testid="ellipsis-dropdown"]');
      expect(ellipsisButton.exists()).toBe(true);

      const dropdownMenu = wrapper.find('.dropdown-menu');
      expect(dropdownMenu.exists()).toBe(true);
      expect(dropdownMenu.classes()).not.toContain('show');

      await ellipsisButton.trigger('click');

      expect(dropdownMenu.classes()).toContain('show');

      await ellipsisButton.trigger('click');
      expect(dropdownMenu.classes()).not.toContain('show');
    });
  });
});
