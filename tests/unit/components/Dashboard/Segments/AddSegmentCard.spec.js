import { mount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import SegmentCard from '@/components/Dashboard/SegmentGroups/AddSegmentCard.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import flushPromises from 'flush-promises';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('SegmentCard.vue', () => {
  let wrapper;
  let mocksOpts;
  const mockContactLists = [
    { id: 1, name: 'Segment 1', tag_id: '123' },
    { id: 2, name: 'Segment 2', tag_id: '456' },
  ];

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'contacts/lists/': { contact_lists: mockContactLists },
    });
    setupIntegrationsAuthAxiosPost({
      'contacts/lists/link-list-groups-response': {
        message: 'Segment added successfully',
        segment: {},
      },
    });

    mocksOpts = createDefaultMocks();

    wrapper = mount(SegmentCard, {
      propsData: {
        group_id: '123',
      },
      ...mocksOpts,
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
  });

  it('opens and closes modal correctly', async () => {
    expect(wrapper.vm.modalOpened).toBe(false);

    await wrapper.find('.segment-card__add-button').trigger('click');
    expect(wrapper.vm.modalOpened).toBe(true);

    await wrapper.find('.segment-card__close-icon').trigger('click');
    expect(wrapper.vm.modalOpened).toBe(false);
  });

  it('fetches contact lists on mount', async () => {
    await flushPromises();
    await nextTick();

    expect(authAxios.get).toHaveBeenCalledWith(
      'contacts/lists/',
      expect.objectContaining({ params: expect.any(Object) })
    );
    expect(wrapper.vm.contact_lists).toEqual(
      mockContactLists.filter(wrapper.vm.getFiltered)
    );
  });

  it('filters out contact lists with the same tag_id', async () => {
    const lists = [
      { id: 1, name: 'Segment 1', tag_id: '123' },
      { id: 2, name: 'Segment 2', tag_id: '456' },
    ];

    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'contacts/lists/': { contact_lists: lists },
    });

    wrapper = mount(SegmentCard, {
      propsData: { group_id: '123' },
      ...mocksOpts,
    });
    await flushPromises();
    await nextTick();

    const filteredLists = wrapper.vm.contact_lists;
    expect(filteredLists).toHaveLength(1);
    expect(filteredLists[0].tag_id).not.toBe('123');
  });

  it('adds a segment to the group', async () => {
    const lists = [
      { id: 1, name: 'Segment 1', tag_id: '456', subscribed: 10 },
      { id: 2, name: 'Segment 2', tag_id: '789', subscribed: 5 },
    ];

    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'contacts/lists/': { contact_lists: lists },
    });
    setupIntegrationsAuthAxiosPost({
      'contacts/lists/link-list-groups-response': {
        message: 'Segment added successfully',
        segment: {},
      },
    });

    wrapper = mount(SegmentCard, {
      propsData: { group_id: '123' },
      ...mocksOpts,
    });
    await flushPromises();

    wrapper.vm.segment = { id: 1, name: 'Segment 1' };

    await wrapper.vm.addSegmentToGroup();
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      'contacts/lists/link-list-groups-response',
      {
        tag_id: '123',
        contact_list_id: 1,
      }
    );
    expect(wrapper.vm.contact_lists).toHaveLength(1);
    expect(wrapper.vm.contact_lists[0].id).toBe(2);
    expect(wrapper.vm.segment).toBeNull();
    expect(wrapper.vm.modalOpened).toBe(false);
    expect(wrapper.vm.loading).toBe(false);
  });

  it('shows error if adding segment fails', async () => {
    const lists = [{ id: 1, name: 'Segment 1', tag_id: '456', subscribed: 10 }];

    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'contacts/lists/': { contact_lists: lists },
    });
    const mockError = {
      response: {
        data: {
          message: 'Failed to add segment',
        },
      },
    };
    jest.mocked(authAxios.post).mockRejectedValueOnce(mockError);

    wrapper = mount(SegmentCard, {
      propsData: { group_id: '123' },
      ...mocksOpts,
    });
    await flushPromises();

    wrapper.vm.segment = { id: 1, name: 'Segment 1' };

    await wrapper.vm.addSegmentToGroup();
    await flushPromises();

    expect(wrapper.vm.loading).toBe(false);
    expect(wrapper.vm.contact_lists).toHaveLength(1);
    expect(wrapper.vm.segment).toEqual({ id: 1, name: 'Segment 1' });

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'error',
      message: mockError,
    });
  });
});
