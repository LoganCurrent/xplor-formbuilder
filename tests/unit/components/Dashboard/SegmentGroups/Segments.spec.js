import authAxios from '@/api/AuthAxios';
import Segments from '@/components/Dashboard/SegmentGroups/Segments.vue';
import BBLoader from '@/components/lib/BBLoader.vue';
import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPut,
  resetIntegrationsAuthAxiosMocks,
  createAuthAxiosResponse,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

function setupSegmentsLegacyAuthAxios({
  segmentsWithContacts = [
    { id: 1, uuid: 'segment-1', name: 'Segment 1' },
    { id: 2, uuid: 'segment-2', name: 'Segment 2' },
  ],
} = {}) {
  resetIntegrationsAuthAxiosMocks();

  setupIntegrationsAuthAxiosGet({
    '/contacts/lists/segments-with-contacts?tag_id=group-1': {
      segments_with_contacts: segmentsWithContacts,
    },
    'v2/segments/hq-synced-and-hq-only': {
      hq_synced_segments: [
        { id: 1, uuid: 'hq-synced-1', name: 'HQ Synced Segment 1' },
        { id: 2, uuid: 'hq-synced-2', name: 'HQ Synced Segment 2' },
      ],
      hq_only_segments: [
        { id: 3, uuid: 'hq-only-1', name: 'HQ Only Segment 1' },
        { id: 4, uuid: 'hq-only-2', name: 'HQ Only Segment 2' },
      ],
    },
  });

  setupIntegrationsAuthAxiosPut({
    '/contacts/lists/order': {},
  });
}

describe('Segments.vue', () => {
  let mocksOpts;

  const createWrapper = ({
    segmentGroupId = 'group-1',
    activeColorIndex = 0,
    loading = false,
    segments = [{ id: 1, uuid: 'segment-1', name: 'Segment 1' }],
    hq_synced_segments = [],
    hq_only_segments = [],
  } = {}) => {
    return shallowMount(Segments, {
      propsData: {
        segmentGroupId,
        activeColorIndex,
      },
      ...mocksOpts,
      stubs: {
        Segment: true,
        AddSegmentCard: true,
        BBLoader: true,
        draggable: true,
        SegmentList: true,
      },
      data() {
        return {
          loading,
          segments,
          hq_synced_segments,
          hq_only_segments,
        };
      },
    });
  };

  beforeEach(() => {
    setupSegmentsLegacyAuthAxios();
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
  });

  it('should call getSegmentsWithContacts on mount for non-HQ accounts', async () => {
    mocksOpts.mocks.$store.getters.isHQ = false;
    createWrapper();
    await flushPromises();
    expect(authAxios.get).toHaveBeenCalledWith(
      '/contacts/lists/segments-with-contacts?tag_id=group-1'
    );
    expect(
      authAxios.get.mock.calls.some(([url]) => url === 'v2/segments/hq-synced-and-hq-only')
    ).toBe(false);
  });

  it('should call getHQSegments on mount for HQ accounts', async () => {
    mocksOpts.mocks.$store.getters.isHQ = true;
    createWrapper();
    expect(authAxios.get).toHaveBeenCalledWith(
      'v2/segments/hq-synced-and-hq-only',
      expect.objectContaining({
        params: {
          group_id: 'group-1',
          sort_by: null,
          search: undefined,
        },
      })
    );
    expect(
      authAxios.get.mock.calls.some(([url]) =>
        url.includes('segments-with-contacts')
      )
    ).toBe(false);
  });

  it('should handle HQ segments response correctly', async () => {
    mocksOpts.mocks.$store.getters.isHQ = true;
    const wrapper = createWrapper();

    // Wait for the component to process the API response
    await flushPromises();
    await nextTick();

    expect(wrapper.vm.hq_synced_segments).toEqual([
      { id: 1, uuid: 'hq-synced-1', name: 'HQ Synced Segment 1' },
      { id: 2, uuid: 'hq-synced-2', name: 'HQ Synced Segment 2' },
    ]);

    expect(wrapper.vm.hq_only_segments).toEqual([
      { id: 3, uuid: 'hq-only-1', name: 'HQ Only Segment 1' },
      { id: 4, uuid: 'hq-only-2', name: 'HQ Only Segment 2' },
    ]);
  });

  it('should handle API error for HQ accounts', async () => {
    const error = {
      response: {
        data: {
          message: 'Failed to fetch HQ segments',
        },
      },
    };
    
    resetIntegrationsAuthAxiosMocks();
    jest.mocked(authAxios.get).mockRejectedValue(error);

    mocksOpts.mocks.$store.getters.isHQ = true;
    createWrapper();

    await flushPromises();
    await nextTick();

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'error',
      message: error,
    });
  });

  it('should display BBLoader when loading', () => {
    const wrapper = createWrapper({ loading: true, segments: [] });
    expect(wrapper.findComponent(BBLoader).exists()).toBe(true);
  });

  it('should apply correct background gradient based on activeColorIndex - index 0', async () => {
    const wrapper = createWrapper({
      activeColorIndex: 0,
      loading: false,
      segments: [{ id: 1, uuid: 'segment-1', name: 'Segment 1' }],
    });

    await nextTick();

    const backgroundStyle = wrapper.vm.wrapperStyle;
    expect(backgroundStyle.background).toBe(
      'linear-gradient(97.02deg, #ffffff 44.52%, #F0FFFA 99.52%)'
    );
  });

  it('should apply correct background gradient based on activeColorIndex - index 2', async () => {
    const wrapper = createWrapper({
      activeColorIndex: 2,
      loading: false,
      segments: [{ id: 1, uuid: 'segment-1', name: 'Segment 1' }],
    });

    await nextTick();

    const backgroundStyle = wrapper.vm.wrapperStyle;
    expect(backgroundStyle.background).toBe(
      'linear-gradient(97.02deg, #ffffff 44.52%, #FBFFE4 99.52%)'
    );
  });

  it('should show search loading overlay for both search and sort operations in HQ accounts', async () => {
    mocksOpts.mocks.$store.getters.isHQ = true;
    const wrapper = createWrapper();

    await nextTick();
    await wrapper.vm.getSegments();
    await nextTick();

    wrapper.vm.hq_synced_segments = [
      { id: 1, uuid: 'hq-synced-1', name: 'HQ Synced Segment 1' },
    ];

    await nextTick();

    expect(wrapper.find('.search-loading-overlay').exists()).toBe(false);
    expect(wrapper.find('.content-container').exists()).toBe(true);

    wrapper.vm.handleSearch('test query');

    expect(wrapper.vm.searchLoading).toBe(true);

    await nextTick();

    expect(wrapper.find('.search-loading-overlay').exists()).toBe(true);
    expect(wrapper.findComponent(BBLoader).exists()).toBe(true);
    expect(wrapper.find('.hq-section').exists()).toBe(true);

    await nextTick();
    expect(wrapper.vm.searchLoading).toBe(false);

    wrapper.vm.handleSortSelection({ value: 'alphabetical' });

    expect(wrapper.vm.searchLoading).toBe(true);

    await nextTick();

    expect(wrapper.find('.search-loading-overlay').exists()).toBe(true);
    expect(wrapper.findComponent(BBLoader).exists()).toBe(true);

    await nextTick();
    expect(wrapper.vm.searchLoading).toBe(false);

    expect(authAxios.get).toHaveBeenCalledWith(
      'v2/segments/hq-synced-and-hq-only',
      expect.objectContaining({
        params: {
          group_id: 'group-1',
          sort_by: 'alphabetical',
          search: 'test query',
        },
      })
    );
  });

  describe('Sort by functionality', () => {
    it('should show sort by button when isHQ', async () => {
      mocksOpts.mocks.$store.getters.isHQ = true;
      const wrapper = createWrapper();

      await nextTick();

      await wrapper.vm.getSegments();
      await nextTick();

      const sortContainer = wrapper.find('.sort-container');
      expect(sortContainer.exists()).toBe(true);

      const dropdownButton = wrapper.findComponent({ name: 'DropdownButton' });
      expect(dropdownButton.exists()).toBe(true);
      expect(dropdownButton.props('label')).toBe('Sort by');
    });

    it('should not show search bar, sort by button when not HQ', async () => {
      mocksOpts.mocks.$store.getters.isHQ = false;
      const wrapper = createWrapper();

      await nextTick();

      const headerContainer = wrapper.find('.header-container');
      expect(headerContainer.exists()).toBe(false);
    });

    it('should call API with selected sort option and search when sort is changed and search is not null', async () => {
      mocksOpts.mocks.$store.getters.isHQ = true;

      const wrapper = createWrapper();

      // Wait for the component to mount and API call to complete
      await nextTick();
      await wrapper.vm.getSegments();
      await nextTick();

      // Simulate sort selection and search
      wrapper.vm.handleSortSelection({ value: 'alphabetical' });
      wrapper.vm.handleSearch('test');

      await nextTick();

      // Verify API is called with the new sort and search value
      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/segments/hq-synced-and-hq-only',
        expect.objectContaining({
          params: {
            group_id: 'group-1',
            sort_by: 'alphabetical',
            search: 'test',
          },
        })
      );
    });
  });

  describe('updateOrders (stuck / persisted segment order sync)', () => {
    it('legacy array payload updates `segments` and sends orders to API', async () => {
      mocksOpts.mocks.$store.getters.isHQ = false;
      const initial = [
        { id: 10, uuid: 'a', name: 'A' },
        { id: 20, uuid: 'b', name: 'B' },
      ];
      setupSegmentsLegacyAuthAxios({ segmentsWithContacts: initial });
      const wrapper = createWrapper({
        loading: false,
        segments: initial,
      });
      await flushPromises();
      await nextTick();

      const reordered = [
        { id: 20, uuid: 'b', name: 'B' },
        { id: 10, uuid: 'a', name: 'A' },
      ];

      await wrapper.vm.updateOrders(reordered);
      await nextTick();

      expect(wrapper.vm.segments).toEqual(reordered);
      expect(authAxios.put).toHaveBeenCalledWith('/contacts/lists/order', {
        group_id: 'group-1',
        orders: [
          { id: reordered[0].id, order: 1 },
          { id: reordered[1].id, order: 2 },
        ],
      });
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'Segment order updated successfully.',
      });
    });

    it('does not call API when the target list is empty', async () => {
      mocksOpts.mocks.$store.getters.isHQ = false;
      setupSegmentsLegacyAuthAxios({ segmentsWithContacts: [] });
      const wrapper = createWrapper({
        loading: false,
        segments: [],
      });
      await flushPromises();
      await nextTick();

      await wrapper.vm.updateOrders([]);
      await nextTick();

      expect(authAxios.put).not.toHaveBeenCalled();
    });

    it('defaults object source to segments when source is omitted', async () => {
      mocksOpts.mocks.$store.getters.isHQ = false;
      const initial = [
        { id: 1, uuid: 'x', name: 'X' },
        { id: 2, uuid: 'y', name: 'Y' },
      ];
      setupSegmentsLegacyAuthAxios({ segmentsWithContacts: initial });
      const wrapper = createWrapper({
        loading: false,
        segments: initial,
      });
      await flushPromises();
      await nextTick();

      const reordered = [wrapper.vm.segments[1], wrapper.vm.segments[0]];
      await wrapper.vm.updateOrders({ segments: reordered });
      await nextTick();

      expect(wrapper.vm.segments).toEqual(reordered);
      expect(authAxios.put).toHaveBeenCalledWith('/contacts/lists/order', {
        group_id: 'group-1',
        orders: [
          { id: 2, order: 1 },
          { id: 1, order: 2 },
        ],
      });
    });

    it('shows error message when updateSegmentGroupOrders rejects', async () => {
      mocksOpts.mocks.$store.getters.isHQ = false;
      const initial = [
        { id: 1, uuid: 'x', name: 'X' },
        { id: 2, uuid: 'y', name: 'Y' },
      ];
      setupSegmentsLegacyAuthAxios({ segmentsWithContacts: initial });
      const error = {
        response: {
          data: {
            message: 'network failed',
          },
        },
      };
      jest.mocked(authAxios.put).mockRejectedValueOnce(error);

      const wrapper = createWrapper({
        loading: false,
        segments: initial,
      });
      await flushPromises();
      await nextTick();

      await wrapper.vm.updateOrders({
        segments: [wrapper.vm.segments[1], wrapper.vm.segments[0]],
      });
      await nextTick();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: error,
      });
    });
  });
});
