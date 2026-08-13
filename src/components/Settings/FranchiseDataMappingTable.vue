<template>
  <BbCard class="card-style bb-card">
    <BBForm @submit.prevent="addNew">
      <BBFormItem>
        <BrandbotTable :data="tableData" :showSkeletonLoading="loading">
          <BrandbotTableColumn prop="name" label="Name" />
          <BrandbotTableColumn label="" prop="id" align="right">
            <template #default="props">
              <div v-if="!$store.getters.contextAccount.is_child">
                <div class="map-link">
                  <router-link
                    :to="{
                      name: 'franchise mapping point',
                      params: {
                        tab: tabToSlug('franchise_mapping'),
                        type: type,
                        id: props.row.id,
                      },
                    }"
                    class="map-link-edit"
                  >
                    <img
                      id="edit-button"
                      src="https://assets.brandbot.com/public/icons/apps/edit.svg"
                      alt="Edit button"
                      class="map-link-edit"
                      data-test="edit-button"
                    />
                  </router-link>
                  <img
                    id="delete-button"
                    class="map-link-delete"
                    src="https://assets.brandbot.com/public/icons/apps/delete.svg"
                    alt="Delete button"
                    @click.stop="deleteAssociation(props.row)"
                  />
                </div>
              </div>
            </template>
          </BrandbotTableColumn>
        </BrandbotTable>
        <ApolloPagination
          :totalItems="totalItems"
          :rowsPerPage="pageSize"
          :currentPage="page"
          @pageChange="currentPage"
        />
      </BBFormItem>
    </BBForm>
    <DeleteFranchiseDataMapping
      v-if="deleteDataMapping"
      :association-name="deleteAssociationName"
      :association-id="deleteAssociationId"
      :type="type"
      data-testid="delete-franchise-data-mapping"
    />
  </BbCard>
</template>
<script>
import {
  addVendorDataPoint,
  getVendorDataTypes,
  saveMappingRelationship,
  updateVendorDataPoint,
} from '@/api';
import EventBus from '@/event-bus';
import DeleteFranchiseDataMapping from './DeleteFranchiseDataMapping.vue';
import ApolloPagination from '@/components/lib/ApolloPagination.vue';
import { tabToSlug } from '@/utils/settingsTabSlugs';

export default {
  props: ['type', 'query'],
  emits: ['mapping-names'],
  components: {
    DeleteFranchiseDataMapping,
    ApolloPagination,
  },
  data() {
    return {
      name: null,
      loading: false,
      activeType: null,
      tableData: [],
      equivalents: [],
      page: 1,
      pageSize: 0,
      totalItems: 0,
      deleteDataMapping: false,
      deleteAssociationName: null,
      deleteAssociationId: null,
    };
  },
  created() {
    this.fetchDataTypes(this.type, this.query, this.page);
  },
  mounted() {
    EventBus.$on('delete_association_modal.close', () => {
      this.deleteDataMapping = false;
      this.deleteAssociationName = null;
      this.deleteAssociationId = null;
    });
    EventBus.$on('deleted_franchise_mapping', () => {
      this.tableData = [];
      this.fetchDataTypes(this.type, this.query, this.page);
    });
  },
  filters: {
    humanType(type) {
      let string = type.replaceAll('_', ' ');
      string = string
        .toLowerCase()
        .split(' ')
        .map((s) => s.charAt(0).toUpperCase() + s.substring(1))
        .join(' ');

      return string;
    },
  },
  watch: {
    query() {
      this.tableData = [];
      this.fetchDataTypes(this.type, this.query);
    },
    type() {
      this.tableData = [];
      this.fetchDataTypes(this.type, this.query);
    },
  },
  methods: {
    tabToSlug,
    currentPage(page) {
      this.page = page;
      this.fetchDataTypes(this.type, this.query, this.page);
    },
    prevPage() {
      if (this.page > 1) {
        this.page = this.page - 1;
        this.fetchDataTypes(this.type, this.query, this.page);
      }
    },
    nextPage() {
      this.page = this.page + 1;
      this.fetchDataTypes(this.type, this.query, this.page);
    },
    setEditable(type) {
      if (type.edit) {
        this.updateRelationship(type);
      } else {
        this.tableData = this.tableData.map((t) =>
          t === type ? { ...t, edit: true } : t
        );
      }
    },
    deleteAssociation(payload) {
      this.deleteDataMapping = true;
      this.deleteAssociationName = payload.name;
      this.deleteAssociationId = payload.id;
    },
    async updateRelationship(type) {
      const payload = {
        franchise_id: type.id,
        child_id: type.equivalent.child_id,
      };

      try {
        const response = await saveMappingRelationship(payload);
        this.tableData = this.tableData.map((t) =>
          t === type ? { ...t, edit: false } : t
        );
        this.$message({ type: 'success', message: response });
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async fetchDataTypes(type = '', query = '', page = 1) {
      this.loading = true;

      try {
        const response = (await getVendorDataTypes(type, query, page)) ?? {};
        const rows = Array.isArray(response.parent_data)
          ? response.parent_data
          : [];

        // TODO: Remove fallback logic once the API is fixed
        this.tableData = rows;
        this.pageSize = response?.page_size ?? rows.length;
        this.totalItems = response?.total_items ?? rows.length;

        this.$emit(
          'mapping-names',
          rows.map((m) => (m && typeof m === 'object' ? m.name : m))
        );
        this.loading = false;
      } catch (err) {
        this.loading = false;
        this.$message({ type: 'error', message: err });
      }
    },
    async updateType(type) {
      const payload = {
        required: type.required,
      };

      try {
        const response = await updateVendorDataPoint(type.id, payload);
        this.$message({ type: 'success', message: response });
        this.fetchDataTypes(this.type, this.query, this.page);
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async addNew() {
      const payload = {
        vendor: this.$store.getters.contextAccount.active_vendors[0],
        name: this.name,
        type: this.type,
      };

      this.loading = true;

      try {
        const response = await addVendorDataPoint(payload);
        this.name = null;
        this.$message({ type: 'success', message: response });
        this.$router.push({
          name: 'franchise mapping point',
          params: {
            tab: tabToSlug('franchise_mapping'),
            type: this.type,
            id: response.type_id,
          },
        });
        this.fetchDataTypes(this.type, this.query, this.page);
        this.loading = false;
      } catch (err) {
        this.loading = false;
        this.$message({ type: 'error', message: err });
      }
    },
  },
};
</script>
<style lang="scss" scoped>
::v-deep .header-row-style {
  font-weight: 400;
  font-size: 12px;
  color: #6a6d7d;
  background-color: #f3f4f6 !important;
  line-height: 16px;
  padding: 10px 6px;
}
::v-deep .bb-card__body {
  padding: 0;
}

::v-deep .data-cell-style {
  font-weight: 500;
  font-size: 14px;
  color: #272431;
  background-color: #ffffff !important;
  padding: 16px 6px;
}
.card-style {
  border-radius: 6px;
}
.map-link {
  display: flex;
  justify-content: flex-end;
}
.map-link-delete {
  margin-left: 10px;
  cursor: pointer;
}
.map-link-edit {
  cursor: pointer;
}
</style>
