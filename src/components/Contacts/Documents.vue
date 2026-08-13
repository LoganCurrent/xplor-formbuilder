<template>
  <div class="documents">
    <BbCard v-loading="loading">
      <div class="display-small" style="margin-bottom: 2rem">
        Contact Documents
      </div>

      <ApolloInputFile
        accept="application/pdf"
        :http-request="uploadFile"
        :on-change="handleChange"
        :file-list="fileList"
        :hide-file-names="true"
      >
        <ApolloButton variant="primary" :loading="loading">
          Upload a PDF
        </ApolloButton>
      </ApolloInputFile>

      <BrandbotTable :data="documents.data" style="margin-top: 1rem">
        <!-- Type -->
        <BrandbotTableColumn prop="type" label="Type" width="100px">
          <template #default="scope">
            <span class="text-capitalize">{{ scope.row.type }}</span>
          </template>
        </BrandbotTableColumn>

        <!-- Name -->
        <BrandbotTableColumn prop="name" label="Document Name" />

        <!-- Created At -->
        <BrandbotTableColumn prop="created_at" label="Created At" width="200px">
          <template #default="scope">{{
            $filters.humanDateTime(scope.row.created_at)
          }}</template>
        </BrandbotTableColumn>

        <!-- Actions -->
        <BrandbotTableColumn label="Actions" align="right" width="200px">
          <template #default="scope">
            <ApolloButton size="sm" @click.stop="openContactDoc(scope.row)"
              >Open</ApolloButton
            >
            <ApolloButton
              size="sm"
              variant="primary"
              state="warning"
              @click.stop="deleteContactDoc(scope.row)"
              >Delete</ApolloButton
            >
          </template>
        </BrandbotTableColumn>
      </BrandbotTable>
      <div class="text-center">
        <ApolloPagination
          :totalItems="documents.total"
          :rowsPerPage="documents.per_page"
          :currentPage="documents.current_page"
          @pageChange="currentChange"
        />
      </div>
    </BbCard>
  </div>
</template>
<script>
import {
  getContactDocuments,
  openContactDocument,
  deleteContactDocument,
  uploadContactDocument,
} from '@/api';
import ApolloPagination from '@/components/lib/ApolloPagination.vue';

export default {
  components: {
    ApolloPagination,
  },
  props: ['contactId'],
  data() {
    return {
      loading: false,
      documents: {
        data: [],
        total: 0,
        per_page: 10,
        current_page: 1,
      },
      fileList: [],
    };
  },
  created() {
    this.fetchContactDocuments();
  },
  methods: {
    handleChange() {
      this.fileList = [];
    },
    uploadFile(payload) {
      const formData = new FormData();
      formData.append('pdf_file', payload.file, payload.file.name);
      formData.append('type', 'pdf');
      formData.append('contact_id', this.contactId);

      this.loading = true;
      uploadContactDocument(formData)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.loading = false;
          this.fetchContactDocuments();
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    currentChange(p) {
      this.fetchContactDocuments(p);
    },
    nextPage(p) {
      this.fetchContactDocuments(p);
    },
    prevPage(p) {
      this.fetchContactDocuments(p);
    },
    fetchContactDocuments(page = 0) {
      getContactDocuments(this.contactId, page)
        .then((response) => {
          this.documents = response.documents;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    openContactDoc(row) {
      this.$confirm(
        'We will be opening this file in a secure window. The link will expire in 15 minutes. Proceed?'
      ).then(() => {
        this.loading = true;
        const payload = {
          contact_id: this.contactId,
          document_id: row.id,
        };
        openContactDocument(payload)
          .then((response) => {
            this.loading = false;
            this.$message({
              type: 'success',
              message: 'Opening document in new tab...',
            });
            window.open(response.url);
          })
          .catch((err) => {
            this.loading = false;
            this.$message({ type: 'error', message: err });
          });
      });
    },
    deleteContactDoc(row) {
      this.$confirm('Are you sure you want to delete this document?').then(
        () => {
          this.loading = true;

          deleteContactDocument(this.contactId, row.id)
            .then((response) => {
              this.loading = false;
              this.$message({ type: 'success', message: response });
              this.fetchContactDocuments();
            })
            .catch((err) => {
              this.loading = false;
              this.$message({ type: 'error', message: err });
            });
        }
      );
    },
  },
};
</script>
<style lang="scss" scoped>
.documents {
  padding: 1.5rem;
  overflow-y: scroll;
}
</style>
