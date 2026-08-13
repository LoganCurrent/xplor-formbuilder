<template>
  <bulk-merge-tag-upload @upload-complete="handleUploadComplete" />
</template>

<script>
import BulkMergeTagUpload from './BulkMergeTagUpload.vue';

export default {
  name: 'AdminBulkMergeTags',
  components: {
    BulkMergeTagUpload,
  },
  methods: {
    handleUploadComplete() {
      this.$store.dispatch('refreshUser');
    },
  },
};
</script>
