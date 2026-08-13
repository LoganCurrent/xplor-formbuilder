<template>
  <BbCard>
    <div class="v2__heading">{{ $filters.humanType(type) }}</div>

    <BBForm @submit.prevent="addNew">
      <BBFormItem v-if="!$store.getters.contextAccount.is_child">
        <label>Data Point Name</label>
        <ApolloInput v-model="name" placeholder="Name" />
      </BBFormItem>

      <BBFormItem v-if="!$store.getters.contextAccount.is_child">
        <ApolloButton variant="primary" @click="addNew" :loading="loading"
          >Add New</ApolloButton
        >
      </BBFormItem>

      <BBFormItem>
        <BrandbotTable :data="tableData" :showSkeletonLoading="loading">
          <BrandbotTableColumn prop="id" label="ID" width="80px" />
          <BrandbotTableColumn prop="name" label="Name" width="200px" />
          <BrandbotTableColumn
            prop="required"
            label="Required"
            align="right"
            width="120px"
          >
            <template #default="scope">
              <div v-if="!$store.getters.contextAccount.is_child">
                <ApolloCheckbox
                  v-model="scope.row.required"
                  @change="updateType(scope.row)"
                />
              </div>
              <div v-if="$store.getters.contextAccount.is_child">
                {{ scope.row.required ? 'Required' : 'Not Required' }}
              </div>
            </template>
          </BrandbotTableColumn>
          <BrandbotTableColumn
            v-if="$store.getters.contextAccount.is_child"
            label="Equivalents"
            prop="equivalent"
            width="200px"
          >
            <template #default="scope">
              <div v-if="!scope.row.edit">
                <div
                  v-for="equivalent in scope.row.equivalentList"
                  :key="equivalent.id"
                >
                  {{ equivalent.name }}
                </div>
              </div>
              <ApolloSelect
                v-else
                v-model="scope.row.equivalentList"
                filterable
                mode="multi"
                placeholder="Equivalent"
                value-key="id"
                :choices="equivalentChoices"
                style="width: 100%"
              />
            </template>
          </BrandbotTableColumn>
          <BrandbotTableColumn
            v-if="$store.getters.contextAccount.is_child"
            fixed="right"
            label="Actions"
            width="120px"
          >
            <template #default="scope">
              <ApolloButton
                variant="subtle"
                size="sm"
                @click.stop="setEditable(scope.row)"
                >{{ scope.row.edit ? 'Done' : 'Edit' }}</ApolloButton
              >
            </template>
          </BrandbotTableColumn>
        </BrandbotTable>
      </BBFormItem>
    </BBForm>
  </BbCard>
</template>
<script>
import {
  getVendorDataTypes,
  addVendorDataPoint,
  updateVendorDataPoint,
  saveMappingRelationship,
} from '@/api';

export default {
  props: ['type', 'query'],
  data() {
    return {
      name: null,
      loading: false,
      activeType: null,
      tableData: [],
      equivalents: [],
      page: 1,
    };
  },
  created() {
    this.fetchDataTypes(this.type, this.query, this.page);
  },
  computed: {
    equivalentChoices() {
      return this.equivalents.map((item) => ({
        label: item.name,
        value: item,
      }));
    },
  },
  watch: {
    type() {
      this.tableData = [];
      this.fetchDataTypes(this.type, this.query);
    },
  },
  methods: {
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
    updateRelationship(type) {
      const payload = {
        franchise_id: type.id,
        child_id: type.equivalentList
          .map((e) => e.child_id)
          .filter((x) => x)[0],
      };
      saveMappingRelationship(payload)
        .then((response) => {
          this.tableData = this.tableData.map((t) =>
            t === type ? { ...t, edit: false } : t
          );
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchDataTypes(type = '', query = '', page = 1) {
      this.data = null;
      this.loading = true;

      getVendorDataTypes(type, query, page)
        .then((response) => {
          this.equivalents = response.equivalents;
          let parentData = response.parent_data;
          for (let idx in parentData) {
            let equivalentList = parentData[idx].equivalent;
            if (equivalentList && Array.isArray(equivalentList)) {
              parentData[idx].equivalentList = equivalentList;
            } else if (equivalentList && typeof equivalentList === 'object') {
              parentData[idx].equivalentList = Object.values(equivalentList);
            } else {
              if (equivalentList)
                parentData[idx].equivalentList = [equivalentList];
              else parentData[idx].equivalentList = [];
            }
          }
          this.tableData = parentData;
          this.loading = false;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    updateType(type) {
      const payload = {
        required: type.required,
      };

      updateVendorDataPoint(type.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.fetchDataTypes(this.type, this.query, this.page);
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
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
          this.fetchDataTypes(this.type, this.query, this.page);
          this.loading = false;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
