<template>
  <BbCard class="bulk-merge-tag-upload" data-testid="bulk-merge-tag-upload">
    <div class="bulk-upload-header">
      <div class="display-small">Bulk Update Merge Tags</div>
      <p class="bulk-upload-description">
        Use this tool to update merge tag values across multiple accounts within
        this brand. Only existing merge tags are updated; new tags are not
        created.
      </p>
      <p class="column-help">
        Required columns: account_id, identifier, value. The identifier is the
        merge tag with or without the brackets and percent signs. After
        uploading your CSV, you must preview changes before applying them.
      </p>
    </div>

    <div class="bulk-upload-body">
      <div class="file-row">
        <input
          id="bulk-merge-tag-csv-input"
          ref="csvFileInput"
          type="file"
          accept="text/csv,text/plain,.csv"
          class="input-file"
          data-testid="bulk-merge-tag-csv-input"
          :disabled="uploading"
          @change="handleFileChange"
        />
        <label for="bulk-merge-tag-csv-input" class="file-label">
          <span data-testid="bulk-merge-tag-file-name">{{ fileName }}</span>
          Browse Files
        </label>
      </div>

      <div class="action-row">
        <ApolloButton
          variant="secondary"
          :disabled="!file || uploading"
          :loading="uploading && uploadingIsDryRun === true"
          data-testid="bulk-merge-tag-preview-button"
          @click="upload(true)"
        >
          Preview Changes
        </ApolloButton>
        <ApolloButton
          variant="primary"
          :disabled="!canApply || uploading"
          :loading="uploading && uploadingIsDryRun === false"
          data-testid="bulk-merge-tag-apply-button"
          @click="applyChanges"
        >
          Apply Changes
        </ApolloButton>
      </div>

      <div v-if="result" class="results" data-testid="bulk-merge-tag-results">
        <p class="results-summary">
          <template v-if="result.dry_run">Preview complete.</template>
          <template v-else>Update complete.</template>
          {{ result.total_records }} records processed —
          {{ result.updated }} updated, {{ result.not_found }} not found,
          {{ result.skipped }} skipped.
        </p>

        <ul
          v-if="result.row_notes?.length"
          class="row-notes"
          data-testid="bulk-merge-tag-row-notes"
        >
          <li v-for="(note, index) in result.row_notes" :key="index">
            {{ note }}
          </li>
        </ul>

        <div
          v-if="result.dry_run && result.preview_changes?.length"
          class="preview-table-wrapper"
          data-testid="bulk-merge-tag-preview-table"
        >
          <table class="table bb-datatable preview-table">
            <thead>
              <tr>
                <th>Account</th>
                <th>Merge Tag</th>
                <th>Previous Value</th>
                <th>New Value</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(change, index) in result.preview_changes"
                :key="`${change.account_id}-${change.identifier}-${index}`"
              >
                <td>
                  <div class="account-cell">
                    <span class="account-name">{{
                      change.account_name || 'Unknown account'
                    }}</span>
                    <span class="account-id">ID {{ change.account_id }}</span>
                  </div>
                </td>
                <td>
                  <code>{{ change.identifier }}</code>
                </td>
                <td>{{ formatPreviewValue(change.previous_value) }}</td>
                <td>{{ formatPreviewValue(change.new_value) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </BbCard>
</template>

<script>
import * as api from '@/api';
import ApolloButton from '@/components/lib/ApolloButton.vue';

export default {
  name: 'BulkMergeTagUpload',
  components: {
    ApolloButton,
  },
  emits: ['upload-complete'],
  data() {
    return {
      file: null,
      fileName: 'No file selected',
      uploading: false,
      uploadingIsDryRun: null,
      previewedFileKey: null,
      activeUploadFileKey: null,
      result: null,
    };
  },
  computed: {
    canApply() {
      return (
        !!this.file && this.previewedFileKey === this.getFileKey(this.file)
      );
    },
  },
  methods: {
    getFileKey(file) {
      if (!file) {
        return null;
      }

      return `${file.name}:${file.size}:${file.lastModified}`;
    },
    handleFileChange(event) {
      const selectedFile = event.target.files?.[0];
      this.file = selectedFile || null;
      this.fileName = selectedFile?.name || 'No file selected';
      this.previewedFileKey = null;
      this.result = null;
    },
    resetFileInput({ preserveResult = false } = {}) {
      if (this.$refs.csvFileInput) {
        this.$refs.csvFileInput.value = '';
      }
      this.file = null;
      this.fileName = 'No file selected';
      this.previewedFileKey = null;
      if (!preserveResult) {
        this.result = null;
      }
    },
    async upload(isDryRun) {
      if (!this.file) {
        return;
      }

      const fileKey = this.getFileKey(this.file);
      this.uploading = true;
      this.uploadingIsDryRun = isDryRun;
      this.activeUploadFileKey = fileKey;

      const formData = new FormData();
      formData.append('csv', this.file, this.file.name);
      formData.append('dry_run', isDryRun ? '1' : '0');

      try {
        const response = await api.restoreMergeTagsFromCsv(formData);

        if (
          this.getFileKey(this.file) !== fileKey ||
          this.activeUploadFileKey !== fileKey
        ) {
          return;
        }

        this.result = response;

        if (isDryRun) {
          this.previewedFileKey = fileKey;
          this.$message({
            type: 'success',
            message: `Preview complete: ${response.updated} rows would be updated.`,
          });
        } else {
          this.$message({
            type: 'success',
            message: `Updated ${response.updated} merge tag values.`,
          });
          this.$emit('upload-complete');
          this.resetFileInput({ preserveResult: true });
        }
      } catch (err) {
        if (
          this.getFileKey(this.file) !== fileKey ||
          this.activeUploadFileKey !== fileKey
        ) {
          return;
        }

        const message =
          err?.response?.data?.message ||
          err?.message ||
          'Failed to upload merge tag CSV.';
        this.$message({ type: 'error', message });
      } finally {
        if (this.activeUploadFileKey === fileKey) {
          this.uploading = false;
          this.uploadingIsDryRun = null;
          this.activeUploadFileKey = null;
        }
      }
    },
    applyChanges() {
      this.upload(false);
    },
    formatPreviewValue(value) {
      if (value === null || value === undefined || value === '') {
        return '(empty)';
      }

      return value;
    },
  },
};
</script>

<style lang="scss" scoped>
.bulk-merge-tag-upload {
  margin-top: 0;
}

.bulk-upload-header {
  margin-bottom: 1rem;
}

.bulk-upload-description {
  margin: 0.5rem 0 0;
  color: var(--xpl-color-text-secondary, #5f6368);
}

.column-help {
  margin: 0 0 1rem;
  font-size: 0.875rem;
  color: var(--xpl-color-text-secondary, #5f6368);

  code {
    font-size: 0.8125rem;
  }
}

.file-row {
  margin-bottom: 1rem;
}

.input-file {
  width: 0.1px;
  height: 0.1px;
  opacity: 0;
  overflow: hidden;
  position: absolute;
  z-index: -1;
}

.file-label {
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--xpl-color-border-default, #dadce0);
  border-radius: 0.5rem;
  font-size: 0.875rem;
}

.action-row {
  display: flex;
  gap: 0.75rem;
  margin-top: 1rem;
}

.results {
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid var(--xpl-color-border-default, #dadce0);
}

.results-summary {
  margin: 0 0 0.75rem;
  font-weight: 500;
}

.row-notes {
  margin: 0;
  padding-left: 1.25rem;
  max-height: 12rem;
  overflow-y: auto;
  font-size: 0.8125rem;
  color: var(--xpl-color-text-secondary, #5f6368);
}

.preview-table-wrapper {
  margin-top: 1rem;
  max-height: 24rem;
  overflow: auto;
}

.preview-table {
  width: 100%;
  font-size: 0.8125rem;

  th,
  td {
    vertical-align: top;
    padding: 0.5rem 0.75rem;
  }

  code {
    font-size: 0.75rem;
  }
}

.account-cell {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
}

.account-name {
  font-weight: 500;
}

.account-id {
  color: var(--xpl-color-text-secondary, #5f6368);
  font-size: 0.75rem;
}
</style>
