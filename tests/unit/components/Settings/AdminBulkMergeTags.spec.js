import { shallowMount } from '@vue/test-utils';
import AdminBulkMergeTags from '@/components/Settings/AdminBulkMergeTags.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import flushPromises from 'flush-promises';

jest.mock('@/api', () => ({
  restoreMergeTagsFromCsv: jest.fn(),
}));

describe('AdminBulkMergeTags.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
    mocksOpts.mocks.$store.dispatch.mockResolvedValue();
    wrapper = shallowMount(AdminBulkMergeTags, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          BulkMergeTagUpload: {
            template: '<div data-testid="bulk-merge-tag-upload-stub" />',
            emits: ['upload-complete'],
          },
        },
      },
    });
  });

  it('renders bulk merge tag upload', () => {
    expect(wrapper.find('[data-testid="bulk-merge-tag-upload-stub"]').exists()).toBe(
      true
    );
  });

  it('refreshes user after bulk upload completes', async () => {
    await wrapper.vm.handleUploadComplete();
    await flushPromises();

    expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith('refreshUser');
  });
});
