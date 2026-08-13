<template>
  <div class="bb-container" v-loading="loading" style="display: block">
    <BbCard class="card-style bb-card association-card">
      <BBForm @submit.prevent="addNew">
        <BBFormItem class="table-cont">
          <BrandbotTable
            v-if="!loading"
            :data="sortedAndFilteredLocations"
            row-key="account_id"
            :default-sort="{ prop: 'account_name', order: 'ascending' }"
            :externalSort="true"
            @sort:update="handleSortUpdate"
          >
            <BrandbotTableColumn
              prop="account_name"
              label="Location"
              width="300px"
              sortable
            />
            <BrandbotTableColumn
              label="Associations"
              align="left"
              width="300px"
            >
              <template #default="props">
                <div>
                  <FranchiseMappingMultiSelect
                    :options="locationOptions[props.row.account_id]"
                    selectKey="child_category_id"
                    :selectedOption="props.row.selected_values[0]"
                    @update:selectedOption="
                      props.row.selected_values[0] = $event
                    "
                    :rowId="props.row.account_id"
                    :locationId="props.row.account_id"
                    :key="props.row.account_id"
                  />
                </div>
              </template>
            </BrandbotTableColumn>
          </BrandbotTable>
        </BBFormItem>
      </BBForm>
    </BbCard>
  </div>
</template>
<script>
import {
  addVendorDataPoint,
  getFranchiseAccountChildData,
  saveMultipleFranchiseAccountChildDataAssociations,
} from '@/api';
import FranchiseMappingMultiSelect from '@/components/Settings/FranchiseMappingMultiSelect.vue';
import EventBus from '@/event-bus';

export default {
  emits: ['data-changed'],
  props: ['type', 'query', 'selectedAssociationProp'],
  computed: {
    selectedAssociation() {
      return this.selectedAssociationProp;
    },
    filteredLocations() {
      if (!this.tableData.locations) return [];
      return this.tableData.locations.filter(
        (data) =>
          !this.query ||
          data.account_name.toLowerCase().includes(this.query.toLowerCase())
      );
    },
    sortedAndFilteredLocations() {
      const locations = [...this.filteredLocations];
      if (!this.sortField || !this.sortOrder) {
        return locations;
      }
      return locations.sort((a, b) => {
        const aValue = a[this.sortField];
        const bValue = b[this.sortField];
        if (aValue === bValue) return 0;
        const comparison = aValue < bValue ? -1 : 1;
        return this.sortOrder === 'ascending' ? comparison : -comparison;
      });
    },
  },
  components: { FranchiseMappingMultiSelect },
  data() {
    return {
      name: null,
      loading: false,
      activeType: null,
      tableData: {},
      page: 1,
      selectedOptions: [],
      selected_association: this.selectedAssociationProp,
      selected_drop_down_config: {
        parent_id: null,
        account_id: null,
        account_name: null,
        selected_values: [],
        available_values: [],
      },
      new_mapping_associations: [],
      selectedRowKey: 'id',
      locationOptions: {},
      sortField: 'account_name',
      sortOrder: 'ascending',
    };
  },
  mounted() {
    EventBus.$on('mapping_association.drop_down.save', (payload) => {
      const { child_account_id, values, parent_id } = payload ?? {};

      this.selected_drop_down_config.account_id = child_account_id;
      this.selected_drop_down_config.selected_values = values;
      this.selected_drop_down_config.parent_id = parent_id;

      const existingAssociation = this.new_mapping_associations.find(
        (a) => a.child_account_id === child_account_id
      );

      if (existingAssociation) {
        existingAssociation.child_datapoints = values;
      } else {
        this.new_mapping_associations = [
          ...this.new_mapping_associations,
          {
            child_account_id,
            franchise_id: parent_id,
            child_datapoints: values,
          },
        ];
      }

      this.$emit('data-changed', true);
    });
  },
  beforeUnmount() {
    EventBus.$off('mapping_association.drop_down.save');
  },
  created() {
    this.fetchFranchiseAccountChildData(true);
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
  methods: {
    async saveEquivalents() {
      const payload = this.new_mapping_associations;

      try {
        const response =
          await saveMultipleFranchiseAccountChildDataAssociations(payload);

        this.$message({ type: 'success', message: response });
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.selected_drop_down_config.available_values = [];
    },
    prevPage() {
      if (this.page > 1) {
        this.page = this.page - 1;
        this.fetchFranchiseAccountChildData(this.type, this.query, this.page);
      }
    },
    nextPage() {
      this.page = this.page + 1;
      this.fetchFranchiseAccountChildData(this.type, this.query, this.page);
    },
    async fetchFranchiseAccountChildData(create) {
      this.loading = true;
      try {
        const response = await getFranchiseAccountChildData(
          this.type,
          this.selectedAssociation.id
        );
        if (create) {
          this.selectedAssociation.name =
            response.parent_data.hq_mapping_point_label;
          // EventBus.$emit(
          //   'selected_mapping_association.name',
          //   response.parent_data.hq_mapping_point_label
          // );
        }
        this.tableData = response.parent_data;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.loading = false;
      this.setMultiSelectOptions();
    },
    addNew() {
      const payload = {
        vendor: this.$store.getters.contextAccount.active_vendors[0],
        name: this.name,
        type: this.type,
      };
      this.loading = true;
      addVendorDataPoint(payload)
        .then((response) => {
          this.name = null;
          this.$message({ type: 'success', message: response });
          this.fetchFranchiseAccountChildData(this.type, this.query, this.page);
          this.loading = false;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    setMultiSelectOptions() {
      if (Array.isArray(this.tableData.locations)) {
        this.tableData.locations.forEach((l) => {
          this.locationOptions = {
            ...this.locationOptions,
            [l.account_id]: l.available_values,
          };
        });
      }
    },
    handleSortUpdate({ prop, order }) {
      this.sortField = prop;
      this.sortOrder = order;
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
  width: 100%;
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
  :hover {
    cursor: default !important;
  }
}
.card-style {
  border-radius: 6px;
}
.edit-pencil-icon {
  margin-left: 6px;
  position: relative;
  bottom: 5px;
  color: #6a6d7d;
  &:hover {
    cursor: pointer !important;
  }
}
.table-cont {
  max-width: 1042px;
}
.association-card ::v-deep .cell {
  overflow: visible;
}
</style>
