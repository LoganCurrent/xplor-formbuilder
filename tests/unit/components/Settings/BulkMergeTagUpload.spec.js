import { shallowMount } from '@vue/test-utils';
import BulkMergeTagUpload from '@/components/Settings/BulkMergeTagUpload.vue';
import * as api from '@/api';
import { createDefaultMocks } from 'tests/test-helpers';
import flushPromises from 'flush-promises';

jest.mock('@/api', () => ({
  restoreMergeTagsFromCsv: jest.fn(),
}));

const { restoreMergeTagsFromCsv } = api;

describe('BulkMergeTagUpload.vue', () => {
  let wrapper;
  let mocksOpts;

  const mockPreviewResponse = {
    dry_run: true,
    total_records: 3,
    updated: 2,
    not_found: 1,
    skipped: 0,
    row_notes: ['Row 2: No merge tag found for account_id=1 identifier=missing'],
    preview_changes: [
      {
        row: 1,
        account_id: 100,
        account_name: 'Location A',
        identifier: 'studio_url',
        previous_value: 'https://old.example.com',
        new_value: 'https://new.example.com',
      },
      {
        row: 3,
        account_id: 101,
        account_name: 'Location B',
        identifier: 'studio_url',
        previous_value: null,
        new_value: 'https://another.example.com',
      },
    ],
  };

  beforeEach(() => {
    restoreMergeTagsFromCsv.mockResolvedValue(mockPreviewResponse);
    mocksOpts = createDefaultMocks();
    wrapper = shallowMount(BulkMergeTagUpload, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          BbCard: { template: '<div><slot /></div>' },
        },
      },
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders upload controls', () => {
    expect(wrapper.find('[data-testid="bulk-merge-tag-upload"]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-testid="bulk-merge-tag-preview-button"]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-testid="bulk-merge-tag-apply-button"]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-testid="bulk-merge-tag-dry-run"]').exists()).toBe(
      false
    );
  });

  it('disables preview until a file is selected', () => {
    expect(
      wrapper.find('[data-testid="bulk-merge-tag-preview-button"]').attributes(
        'disabled'
      )
    ).toBeDefined();
  });

  it('runs a dry-run preview and enables apply', async () => {
    const file = new File(['account_id,tag_name,tag_value\n1,a,b\n'], 'tags.csv', {
      type: 'text/csv',
    });

    wrapper.vm.file = file;
    wrapper.vm.fileName = file.name;
    await wrapper.vm.upload(true);
    await flushPromises();

    expect(restoreMergeTagsFromCsv).toHaveBeenCalledTimes(1);
    const formData = restoreMergeTagsFromCsv.mock.calls[0][0];
    expect(formData.get('dry_run')).toBe('1');

    expect(wrapper.vm.canApply).toBe(true);
    expect(wrapper.find('[data-testid="bulk-merge-tag-results"]').text()).toContain(
      '2 updated'
    );
    expect(
      wrapper.find('[data-testid="bulk-merge-tag-apply-button"]').attributes(
        'disabled'
      )
    ).not.toBe('true');
    expect(wrapper.find('[data-testid="bulk-merge-tag-preview-table"]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-testid="bulk-merge-tag-preview-table"]').text()).toContain(
      'https://old.example.com'
    );
    expect(wrapper.find('[data-testid="bulk-merge-tag-preview-table"]').text()).toContain(
      'https://new.example.com'
    );
    expect(wrapper.find('[data-testid="bulk-merge-tag-preview-table"]').text()).toContain(
      '(empty)'
    );
  });

  it('applies changes after preview', async () => {
    restoreMergeTagsFromCsv
      .mockResolvedValueOnce(mockPreviewResponse)
      .mockResolvedValueOnce({
        ...mockPreviewResponse,
        dry_run: false,
      });

    const file = new File(['account_id,identifier,value\n1,a,b\n'], 'tags.csv', {
      type: 'text/csv',
    });

    wrapper.vm.file = file;
    await wrapper.vm.upload(true);
    await flushPromises();

    await wrapper.find('[data-testid="bulk-merge-tag-apply-button"]').trigger('click');
    await flushPromises();

    expect(restoreMergeTagsFromCsv).toHaveBeenCalledTimes(2);
    const applyFormData = restoreMergeTagsFromCsv.mock.calls[1][0];
    expect(applyFormData.get('dry_run')).toBe('0');
    expect(wrapper.emitted('upload-complete')).toHaveLength(1);
    expect(wrapper.find('[data-testid="bulk-merge-tag-results"]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-testid="bulk-merge-tag-results"]').text()).toContain(
      'Update complete.'
    );
    expect(wrapper.find('[data-testid="bulk-merge-tag-row-notes"]').exists()).toBe(
      true
    );
  });

  it('ignores stale preview results when the file changes mid-request', async () => {
    let resolvePreview;
    restoreMergeTagsFromCsv.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePreview = resolve;
        })
    );

    const firstFile = new File(['account_id,identifier,value\n1,a,b\n'], 'first.csv', {
      type: 'text/csv',
    });
    const secondFile = new File(['account_id,identifier,value\n2,c,d\n'], 'second.csv', {
      type: 'text/csv',
    });

    wrapper.vm.file = firstFile;
    const previewPromise = wrapper.vm.upload(true);

    wrapper.vm.file = secondFile;
    wrapper.vm.handleFileChange({
      target: { files: [secondFile] },
    });

    resolvePreview(mockPreviewResponse);
    await previewPromise;
    await flushPromises();

    expect(wrapper.vm.canApply).toBe(false);
    expect(wrapper.find('[data-testid="bulk-merge-tag-results"]').exists()).toBe(
      false
    );
  });
});
