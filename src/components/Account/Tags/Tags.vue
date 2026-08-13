<template>
  <div>
    <div class="nav-subheader">
      <div class="nav-inner">
        <div>Account Tags</div>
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

    <div class="tags">
      <div class="heading">
        <h1>Your account tags</h1>
        <ApolloButton
          variant="primary"
          @click.stop="new_tag_modal = !new_tag_modal"
          >Create a New Tag</ApolloButton
        >
      </div>

      <BrandbotTable :data="tags" v-loading="loading">
        <BrandbotTableColumn label="Tag">
          <template #default="scope">
            <div v-if="!scope.row.toggled">{{ scope.row.name }}</div>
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
              <ApolloButton size="sm" @click.stop="archiveTag(scope.row)"
                >Archive</ApolloButton
              >
            </div>
            <div v-if="scope.row.toggled">
              <ApolloButton
                variant="primary"
                size="sm"
                data-testid="save-button"
                @click.stop="editTag(scope.row)"
                >Save</ApolloButton
              >
            </div>
          </template>
        </BrandbotTableColumn>
      </BrandbotTable>
    </div>
    <NewTagModal v-if="new_tag_modal" />
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import { navigateIfDifferent } from '@/utils/router';
import NewTagModal from './NewTagModal.vue';
import BrandbotTable from '@/components/lib/ApolloTable/BrandbotTable.vue';
import BrandbotTableColumn from '@/components/lib/ApolloTable/BrandbotTableColumn.vue';

export default {
  components: {
    NewTagModal,
    BrandbotTable,
    BrandbotTableColumn,
  },
  data() {
    return {
      loading: false,
      new_tag_modal: false,
      tags: [],
      tabs: {
        media: false,
        saved_links: false,
        pdf: false,
        templates: false,
        tags: true,
      },
    };
  },
  mounted() {
    EventBus.$on('new_tag_modal.close', () => {
      this.new_tag_modal = false;
      this.fetchTags();
    });
  },
  created() {
    this.fetchTags();
  },
  methods: {
    navigateTo(path) {
      navigateIfDifferent(this.$router, this.$route, path);
    },
    toggleRow(tag) {
      tag.toggled = !tag.toggled;
    },
    editTag(tag) {
      this.loading = true;
      api
        .updateTag(tag.id, { name: tag.name })
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response.message });
          this.toggleRow(tag);
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    archiveTag(tag) {
      this.$confirm('Are you sure you want to archive this Tag?')
        .then(() => {
          this.loading = true;
          api
            .deleteTag(tag.id)
            .then((response) => {
              this.$message({ type: 'success', message: response.message });
              this.fetchTags();
              this.loading = false;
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
    fetchTags() {
      this.loading = true;
      api
        .getCustomTags()
        .then((response) => {
          this.loading = false;
          this.tags = response.tags.map((tag) => ({
            ...tag,
            toggled: false,
          }));
        })
        .catch((err) => {
          this.loading = false;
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

.tags {
  padding-top: 2rem;
  margin-left: auto;
  margin-right: auto;
  max-width: 44.375rem;
}

.tags .heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.75rem;
}

.tags .heading h1 {
  font-size: 1.25rem;
  color: rgb(46, 68, 87);
}
</style>
