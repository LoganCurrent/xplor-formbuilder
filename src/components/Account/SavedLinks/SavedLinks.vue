<template>
  <div>
    <div class="nav-subheader">
      <div class="nav-inner">
        <div>Account Saved Links</div>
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

    <div class="saved-links">
      <div class="heading">
        <h1>Your account Saved Links</h1>
        <ApolloButton
          variant="primary"
          @click.stop="new_link_modal = !new_link_modal"
          >Add a Saved Link</ApolloButton
        >
      </div>

      <BrandbotTable :data="savedLinksFiltered" v-loading="loading">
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
            </div>
            <div v-if="scope.row.toggled">
              <ApolloInput
                type="text"
                v-model="scope.row.name"
                placeholder="Name"
              />
              <ApolloInput
                type="text"
                v-model="scope.row.url"
                placeholder="Url"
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
    <NewSavedLinkModal v-if="new_link_modal" />
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import { navigateIfDifferent } from '@/utils/router';
import NewSavedLinkModal from './NewSavedLinkModal.vue';
import BrandbotTable from '@/components/lib/ApolloTable/BrandbotTable.vue';
import BrandbotTableColumn from '@/components/lib/ApolloTable/BrandbotTableColumn.vue';

export default {
  components: {
    NewSavedLinkModal,
    BrandbotTable,
    BrandbotTableColumn,
  },
  data() {
    return {
      loading: false,
      new_link_modal: false,
      saved_links: [],
      search: '',
      tabs: {
        media: false,
        saved_links: true,
        pdf: false,
        templates: false,
        tags: false,
      },
    };
  },
  mounted() {
    EventBus.$on('new_saved_link_modal.close', () => {
      this.new_link_modal = false;
      this.fetchSavedLinks();
    });
  },
  created() {
    this.fetchSavedLinks();
  },
  computed: {
    savedLinksFiltered() {
      if (this.search.length) {
        return this.saved_links.filter((sl) =>
          sl.name.toLowerCase().includes(this.search.toLowerCase())
        );
      }

      return this.saved_links;
    },
  },
  methods: {
    navigateTo(path) {
      navigateIfDifferent(this.$router, this.$route, path);
    },
    archiveAccountAsset(link) {
      this.$confirm('Are you sure you want to archive this Saved Link?')
        .then(() => {
          const payload = {
            type: 'link',
            link_id: link.id,
          };

          this.loading = true;
          api
            .deleteAccountAsset(payload)
            .then((response) => {
              this.loading = false;
              this.$message({ type: 'success', message: response.message });
              this.fetchSavedLinks();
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
    updateAccountAsset(link) {
      const payload = {
        name: link.name,
        url: link.url,
      };

      this.loading = true;
      api
        .updateAccountAsset(link.id, payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response.message });
          this.toggleRow(link);
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    toggleRow(link) {
      link.toggled = !link.toggled;
    },
    fetchSavedLinks() {
      this.loading = true;
      api
        .getSavedLinks()
        .then((response) => {
          this.loading = false;
          this.saved_links = response.saved_links.map((link) => ({
            ...link,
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

.saved-links {
  padding-top: 2rem;
  margin-left: auto;
  margin-right: auto;
  max-width: 44.375rem;
}

.saved-links .heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.75rem;
}

.saved-links .heading h1 {
  font-size: 1.25rem;
  color: rgb(46, 68, 87);
}
</style>
