import { getSegmentsWithContacts } from '@/api';
import Segment from '@/components/Dashboard/SegmentGroups/Segment.vue';
import Segments from '@/components/Dashboard/SegmentGroups/Segments.vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
jest.mock('@/api', () => ({
  getSegmentsWithContacts: jest.fn(),
  getContactLists: jest.fn().mockResolvedValue({ contact_lists: [] }),
  linkListToGroupWithResponse: jest.fn(),
}));

describe('Segments.vue', () => {
  let wrapper;
  let mocksOpts;
  const mockSegments = [
    { uuid: '123', name: 'Segment 1', id: '1' },
    { uuid: '456', name: 'Segment 2', id: '2' },
  ];

  const createWrapper = () => {
    return mount(Segments, {
      propsData: {
        segmentGroupId: '1',
      },
      ...mocksOpts,
      data() {
        return {
          name: null,
          loading: false,
        };
      },
    });
  };

  beforeEach(async () => {
    mocksOpts = createDefaultMocks({
      getters: {
        isHQ: false,
      },
    });
    wrapper = createWrapper();
    await nextTick();
  });

  it('shows only Add Segment card if no segments', async () => {
    getSegmentsWithContacts.mockResolvedValue({
      segments_with_contacts: [],
    });

    await flushPromises();

    expect(wrapper.find('[data-testid="add-segment-card"]').exists()).toBe(
      true
    );
  });

  it('calls getSegments on mount', async () => {
    getSegmentsWithContacts.mockResolvedValue({
      segments_with_contacts: mockSegments,
    });

    await flushPromises();
    expect(getSegmentsWithContacts).toHaveBeenCalledWith('1');
  });

  it('renders Segment components when segments are loaded', async () => {
    getSegmentsWithContacts.mockResolvedValue({
      segments_with_contacts: mockSegments,
    });

    wrapper = createWrapper({
      segmentGroupId: '1',
    });

    await flushPromises();

    const groups = wrapper.findAllComponents(Segment);
    expect(groups).toHaveLength(mockSegments.length);
  });

  it('trigger update segments', async () => {
    getSegmentsWithContacts.mockResolvedValue({
      segments_with_contacts: mockSegments,
    });

    wrapper = createWrapper({
      segmentGroupId: '1',
    });

    await flushPromises();

    const groups = wrapper.findAllComponents(Segment);
    expect(groups).toHaveLength(mockSegments.length);

    wrapper.vm.updateSingleSegment({
      uuid: '123',
      name: 'New segment name',
      id: '1',
    });

    await nextTick();
    expect(wrapper.vm.segments[0].name).toEqual('New segment name');
  });
});
