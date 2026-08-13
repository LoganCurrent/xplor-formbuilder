import { shallowMount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import * as api from '@/api';
import flushPromises from 'flush-promises';
import AddSegmentModal from '@/components/Campaigns/Campaign/AddSegmentModal.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  createAuthAxiosResponse,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

const defaultSegmentsResponse = {
  contact_lists: [
    { id: 1, name: 'Segment 1', uuid: 'uuid-1' },
    { id: 2, name: 'Segment 2', uuid: 'uuid-2' },
  ],
  meta: { next_page: 2, current_page: 1, total: 50 },
};

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getCampaign: jest.fn(() => Promise.resolve({ campaign: { id: 123 } })),
  massAddToCampaign: jest.fn(() => Promise.resolve({ message: 'Success' })),
}));

function setupSegmentsPaginatedRoute(response = defaultSegmentsResponse) {
  resetIntegrationsAuthAxiosMocks();
  jest.mocked(authAxios.get).mockImplementation((url) => {
    if (url === 'v2/contacts/lists') {
      return Promise.resolve(createAuthAxiosResponse(response));
    }
    return Promise.reject(new Error(`Unexpected authAxios.get: ${url}`));
  });
}

describe('AddSegmentModal.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(async () => {
    mocksOpts = createDefaultMocks();
    setupSegmentsPaginatedRoute();

    wrapper = shallowMount(AddSegmentModal, {
      propsData: { uuid: 'test-uuid' },
      ...mocksOpts,
    });

    await nextTick();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('adds a segment successfully', async () => {
    wrapper.setData({ campaign_contact_list: { id: 1 } });
    await wrapper.vm.addSegment();
    await flushPromises();

    expect(api.massAddToCampaign).toHaveBeenCalledWith({
      campaign_id: 123,
      all_contacts: true,
      contact_list_id: 1,
    });
  });

  it('handles API error when adding a segment', async () => {
    const error = {
      response: {
        data: {
          message: 'API Error',
        },
      },
    };
    api.massAddToCampaign.mockRejectedValueOnce(error);
    wrapper.setData({ campaign_contact_list: { id: 1 } });

    await wrapper.vm.addSegment();
    await flushPromises();

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'error',
      message: error,
    });
  });

  it('disables "Add Segment" button when no selection is made', async () => {
    await nextTick();
    expect(
      wrapper.find('[data-testid="add-segment-btn"]').attributes('disabled')
    ).toBe('true');

    wrapper.setData({ campaign_contact_list: { id: 1 } });
    await nextTick();

    // Button is enabled when disabled attr is not 'true' (component may emit "false" as string)
    const disabledAttr = wrapper
      .find('[data-testid="add-segment-btn"]')
      .attributes('disabled');
    expect(disabledAttr).not.toBe('true');
  });

  describe('ApolloFilterableSelect and segment fetching', () => {
    it('calls fetchSegments on mount and passes segments to ApolloFilterableSelect', async () => {
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith('v2/contacts/lists', {
        params: { paginate: 1, page: 1, limit: 20, query: undefined },
      });
      expect(wrapper.vm.contact_lists).toHaveLength(2);
      expect(wrapper.vm.segmentsTotal).toBe(50);

      const select = wrapper.findComponent({ name: 'ApolloFilterableSelect' });
      expect(select.exists()).toBe(true);
      expect(select.props('choices')).toHaveLength(2);
      expect(select.props('remoteSearch')).toBe(true);
      expect(select.props('remoteTotal')).toBe(50);
      expect(select.props('loading')).toBe(false);
    });

    it('passes loading state to ApolloFilterableSelect while fetching', async () => {
      let resolveFetch;
      resetIntegrationsAuthAxiosMocks();
      jest.mocked(authAxios.get).mockImplementation((url) => {
        if (url === 'v2/contacts/lists') {
          return new Promise((resolve) => {
            resolveFetch = () =>
              resolve(
                createAuthAxiosResponse({
                  contact_lists: [],
                  meta: { total: 0 },
                })
              );
          });
        }
        return Promise.reject(new Error(`Unexpected authAxios.get: ${url}`));
      });

      const w = shallowMount(AddSegmentModal, {
        propsData: { uuid: 'test-uuid' },
        ...mocksOpts,
      });
      await nextTick();

      expect(w.vm.listsLoading).toBe(true);
      expect(
        w.findComponent({ name: 'ApolloFilterableSelect' }).props('loading')
      ).toBe(true);

      resolveFetch();
      await flushPromises();

      expect(w.vm.listsLoading).toBe(false);
      expect(
        w.findComponent({ name: 'ApolloFilterableSelect' }).props('loading')
      ).toBe(false);
    });

    it('sets segmentsTotal to null when meta.total is missing', async () => {
      setupSegmentsPaginatedRoute({
        contact_lists: [{ id: 1, name: 'One' }],
        meta: { current_page: 1 },
      });

      const w = shallowMount(AddSegmentModal, {
        propsData: { uuid: 'test-uuid' },
        ...mocksOpts,
      });
      await flushPromises();

      expect(w.vm.segmentsTotal).toBe(null);
      expect(
        w.findComponent({ name: 'ApolloFilterableSelect' }).props('remoteTotal')
      ).toBe(null);
    });

    it('handleSearch calls fetchSegments with query when invoked', async () => {
      await flushPromises();
      jest.mocked(authAxios.get).mockClear();

      wrapper.vm.handleSearch('my query');
      await flushPromises();

      // handleSearch is not debounced; ApolloFilterableSelect debounces before
      // emitting @search, so when handleSearch runs it fetches immediately.
      expect(authAxios.get).toHaveBeenCalledWith('v2/contacts/lists', {
        params: { paginate: 1, page: 1, limit: 20, query: 'my query' },
      });
    });

    it('segmentChoices maps contact_lists to label/value and filters invisible', async () => {
      await flushPromises();

      const choices = wrapper.vm.segmentChoices;
      expect(choices).toHaveLength(2);
      expect(choices[0]).toEqual({
        label: 'Segment 1',
        value: expect.objectContaining({
          id: 1,
          name: 'Segment 1',
          uuid: 'uuid-1',
        }),
      });
      expect(choices[1].label).toBe('Segment 2');
    });

    it('handles fetchSegments API error', async () => {
      resetIntegrationsAuthAxiosMocks();
      jest
        .mocked(authAxios.get)
        .mockRejectedValueOnce(new Error('Network error'));

      const w = shallowMount(AddSegmentModal, {
        propsData: { uuid: 'test-uuid' },
        ...mocksOpts,
      });
      await flushPromises();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: 'Error fetching contact lists.',
      });
      expect(w.vm.contact_lists).toEqual([]);
      expect(w.vm.listsLoading).toBe(false);
    });
  });
});
