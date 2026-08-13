<template>
  <div>
    <div class="nav-subheader">
      <div class="nav-inner">
        <div>Account Saved PDFs</div>
        <div class="nav-pills">
          <div
            :class="[tabs.media ? 'active' : '', 'pill']"
            @click="navigateTo('/account/assets')"
          >
            Media
          </div>
          <div
            :class="[tabs.saved_links ? 'active' : '', 'pill']"
            @click="navigateTo('/account/saved-links')"
          >
            Saved Links
          </div>
          <div
            :class="[tabs.pdf ? 'active' : '', 'pill']"
            @click="navigateTo('/account/saved-pdfs')"
          >
            Saved PDFs
          </div>
          <div
            :class="[tabs.templates ? 'active' : '', 'pill']"
            @click="navigateTo('/account/templates')"
          >
            Templates
          </div>
          <div
            :class="[tabs.tags ? 'active' : '', 'pill']"
            @click="navigateTo('/account/tags')"
          >
            Tags
          </div>
        </div>
      </div>
    </div>

    <div class="saved-pdfs">
      <div class="heading">
        <h1>Your account Saved PDFs</h1>
        <ApolloInputFile
          :multiple="false"
          accept="application/pdf"
          :http-request="uploadFile"
          :on-change="handleChange"
          :file-list="fileList"
          :hide-file-names="true"
        >
          <ApolloButton variant="primary" :loading="loading"
            >Upload a PDF</ApolloButton
          >
        </ApolloInputFile>
      </div>

      <BrandbotTable :data="savedPdfsFiltered" v-loading="loading">
        <BrandbotTableColumn label="Link">
          <template #header>
            <ApolloInput v-model="search" size="mini" placeholder="Search" />
          </template>
          <template #default="scope">
            <div v-if="!scope.row.toggled">
              {{ scope.row.name }}
              <div class="small text-muted">
                <a :href="scope.row.url" target="_blank">{{ scope.row.url }}</a>
              </div>
              <div class="small text-muted">
                {{ $filters.humanDateTime(scope.row.created_at) }}
              </div>
            </div>
            <div v-if="scope.row.toggled">
              <ApolloInput
                type="text"
                v-model="scope.row.name"
                placeholder="Name"
              />
            </div>
          </template>
        </BrandbotTableColumn>
        <BrandbotTableColumn align="right" label="Actions">
          <template #default="scope">
            <div v-if="!scope.row.toggled">
              <ApolloButton
                variant="subtle"
                size="sm"
                @click.stop="toggleRow(scope.row)"
                >Edit</ApolloButton
              >
              <ApolloButton
                size="sm"
                @click.stop="archiveAccountAsset(scope.row)"
                >Archive</ApolloButton
              >
            </div>
            <div v-if="scope.row.toggled">
              <ApolloButton
                variant="primary"
                size="sm"
                data-testid="save-button"
                @click.stop="updateAccountAsset(scope.row)"
                >Save</ApolloButton
              >
            </div>
          </template>
        </BrandbotTableColumn>
      </BrandbotTable>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import { navigateIfDifferent } from '@/utils/router';
import BrandbotTable from '@/components/lib/ApolloTable/BrandbotTable.vue';
import BrandbotTableColumn from '@/components/lib/ApolloTable/BrandbotTableColumn.vue';

export default {
  components: {
    BrandbotTable,
    BrandbotTableColumn,
  },
  data() {
    return {
      loading: false,
      saved_pdfs: [],
      search: '',
      fileList: [],
      tabs: {
        media: false,
        saved_links: false,
        pdf: true,
        templates: false,
        tags: false,
      },
    };
  },
  created() {
    this.fetchPDFs();
  },
  computed: {
    savedPdfsFiltered() {
      if (this.search.length) {
        return this.saved_pdfs.filter((sp) =>
          sp.name.toLowerCase().includes(this.search.toLowerCase())
        );
      }

      return this.saved_pdfs;
    },
  },
  methods: {
    navigateTo(path) {
      navigateIfDifferent(this.$router, this.$route, path);
    },
    handleChange() {
      this.fileList = [];
    },
    uploadFile(payload) {
      const formData = new FormData();
      formData.append('pdf_file', payload.file, payload.file.name);
      formData.append('type', 'pdf');

      this.loading = true;
      api
        .uploadAssetImage(formData)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.loading = false;
          this.fetchPDFs();
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    archiveAccountAsset(pdf) {
      this.$confirm('Are you sure you want to archive this Saved PDF?')
        .then(() => {
          const payload = {
            type: 'pdf',
            pdf_id: pdf.id,
          };

          this.loading = true;
          api
            .deleteAccountAsset(payload)
            .then((response) => {
              this.loading = false;
              this.$message({ type: 'success', message: response });
              this.fetchPDFs();
            })
            .catch((err) => {
              this.loading = false;
              this.$message({ type: 'error', message: err });
            });
        })
        .catch(() => {
          // User cancelled confirmation - do nothing
        });
    },
    updateAccountAsset(pdf) {
      const payload = {
        name: pdf.name,
      };

      this.loading = true;
      api
        .updateAccountAsset(pdf.id, payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
          this.toggleRow(pdf);
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    toggleRow(pdf) {
      pdf.toggled = !pdf.toggled;
    },
    fetchPDFs() {
      api
        .getSavedPdfs()
        .then((response) => {
          this.saved_pdfs = response.pdfs.map((pdf) => ({
            ...pdf,
            toggled: false,
          }));
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.nav-inner {
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

.saved-pdfs {
  padding-top: 2rem;
  margin-left: auto;
  margin-right: auto;
  max-width: 44.375rem;
}

.saved-pdfs .heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.75rem;
}

.saved-pdfs .heading h1 {
  font-size: 1.25rem;
  color: rgb(46, 68, 87);
}
</style>
