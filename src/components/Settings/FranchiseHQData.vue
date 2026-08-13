<template>
  <div class="franchise-data">
    <div class="sidebar">
      <div
        v-for="map_type in available_mapping_types"
        :key="map_type.__id"
        :class="['sidebar-item', activeType === map_type ? 'item-active' : '']"
        @click.stop="toggleItem(map_type)"
      >
        {{ $filters.humanType(map_type ?? '') }}
      </div>
    </div>
    <div class="center">
      <div class="mapping-data">
        <div
          class="mapping-data-type-back-link"
          v-if="selectedAssociationExists"
        >
          <span style="cursor: pointer" @click.stop="resetSelection">{{
            capitalizeType
          }}</span>
          <span class="back-spacer"> <ApolloIcon icon="chevron-right" /> </span
          ><span style="color: #272431">{{ selectedAssociationName }}</span>
        </div>
        <div
          class="mapping-header"
          :class="{
            'mapping-header-column': showSegmentCallout,
          }"
        >
          <div v-if="selectedAssociationExists" class="mapping-title">
            <div v-if="is_editing">
              <input
                type="text"
                @blur="toggleEditValue"
                @keyup.enter="toggleEditValue"
                :class="{
                  'form-control': true,
                  'is-invalid': v$.name.$error,
                }"
                @input="v$.name.$touch()"
                v-model="name"
                data-test="edit_name"
              />
            </div>
            <div v-else>
              <span @click="toggleEditValue">
                {{ name !== '' ? name : selectedAssociationName }}
              </span>
            </div>

            <div v-if="v$.name.$error" class="helper-text-wrapper">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                height="12"
                width="12"
                viewBox="0 0 512 512"
                fill="#C2210F"
              >
                <path
                  fill="#c2210f"
                  d="M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zm0-384c13.3 0 24 10.7 24 24l0 112c0 13.3-10.7 24-24 24s-24-10.7-24-24l0-112c0-13.3 10.7-24 24-24zM224 352a32 32 0 1 1 64 0 32 32 0 1 1 -64 0z"
                />
              </svg>
              <span class="small text-error">
                A {{ activeType }} mapping with this name already exists
              </span>
            </div>
          </div>

          <div v-if="!selectedAssociationExists" class="mapping-title">
            {{ $filters.humanType(activeType ?? '') }} Mapping
          </div>

          <xpl-badge variant="warning" v-if="showSegmentCallout">
            To populate this page with an item for mapping, create the segment
            first.</xpl-badge
          >

          <ApolloButton
            v-if="
              !selectedAssociationExists &&
              activeType !== 'tags' &&
              activeType !== 'segments'
            "
            style="white-space: normal"
            variant="secondary"
            @click="new_association_dialog_visible = true"
          >
            Add {{ singularAndCapitalize }} Association
          </ApolloButton>

          <ApolloButton
            v-if="!selectedAssociationExists && activeType === 'tags'"
            style="white-space: normal"
            variant="secondary"
            @click="new_tag_association_modal_visible = true"
          >
            Add Tag Association
          </ApolloButton>

          <div class="buttonWrapper" v-if="selectedAssociationExists">
            <span class="deleteAssosiation bb-inline-block">
              <ApolloButton variant="secondary" @click="deleteAssociation()">
                Delete
              </ApolloButton></span
            >

            <ApolloButton
              variant="primary"
              @click="saveAssociationName"
              :disabled="v$.name.$error || (!data_changed && !hasChanges)"
              data-test="save_button"
            >
              Save
            </ApolloButton>
          </div>
        </div>
        <div
          class="mapping-data-type-back-link"
          v-if="
            selectedAssociationExists &&
            activeType === mappingTypes.FREE_CREDITS
          "
        >
          <span data-test-fc-warning>
            Only credits that are $0 and do not have associated penalties can be
            mapped in this section !
          </span>
        </div>
        <ApolloModal
          :is-open="new_association_dialog_visible"
          @modalClosed="new_association_dialog_visible = false"
        >
          <template #title>Add New Association</template>
          <template #body>
            <ApolloInput
              :model-value="new_association_name"
              placeholder="Name your association"
              @input="(value) => (new_association_name = value)"
              @keydown.enter.prevent="addNewAssociation"
              required
            />
          </template>
          <template #secondary>
            <ApolloButton
              variant="secondary"
              @click.prevent="new_association_dialog_visible = false"
            >
              Cancel
            </ApolloButton>
          </template>
          <template #primary>
            <ApolloButton
              variant="primary"
              @click.prevent="addNewAssociation()"
            >
              Save
            </ApolloButton>
          </template>
        </ApolloModal>
        <BBForm @submit.prevent>
          <BBFormItem>
            <ApolloInput
              class="search"
              placeholder="Search"
              v-model="query"
              ref="itemSearch"
            />
          </BBFormItem>
        </BBForm>
        <FranchiseDataMappingTable
          data-test-mapping-table
          v-if="activeType && !selectedAssociationExists"
          :type="activeType"
          :query="query"
          @mapping-names="updateMappingNames"
        />
        <FranchiseMappingAssociation
          data-test-association-table
          v-if="activeType && selectedAssociationExists"
          :type="activeType"
          :query="query"
          :displayType="capitalizeType"
          :selectedAssociationProp="association_selected"
          @data-changed="handleDataChanged"
          ref="franchiseMappingAssociation"
        />
        <DeleteFranchiseDataMapping
          v-if="deleteDataMapping"
          :association-name="association_selected.name"
          :association-id="association_selected.id"
          :type="activeType"
        />
      </div>
    </div>
    <NewTagModalMappingVue v-if="new_tag_association_modal_visible" />
  </div>
</template>

<script>
import {
  addVendorDataPoint,
  getFranchiseAccountChildData,
  getVendorDataTypes,
  updateFranchiseMappings,
} from '@/api';
import EventBus from '@/event-bus';
import useVuelidate from '@vuelidate/core';
import DeleteFranchiseDataMapping from './DeleteFranchiseDataMapping.vue';
import FranchiseDataMappingTable from './FranchiseDataMappingTable.vue';
import mappingTypes from './FranchiseHQDataSidebar.enum';
import FranchiseMappingAssociation from './FranchiseMappingAssociation.vue';
import NewTagModalMappingVue from './NewTagModalMapping.vue';
import ApolloModal from '@/components/lib/ApolloModal.vue';
import ApolloInput from '@/components/lib/ApolloInput.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import { tabToSlug } from '@/utils/settingsTabSlugs';

export default {
  props: ['associationSelectedId', 'type'],
  components: {
    FranchiseDataMappingTable,
    FranchiseMappingAssociation,
    NewTagModalMappingVue,
    DeleteFranchiseDataMapping,
    ApolloModal,
    ApolloInput,
    ApolloButton,
  },
  setup: () => ({ v$: useVuelidate() }),
  data() {
    return {
      available_mapping_types: [],
      types: [],
      loading: false,
      activeType: this.type,
      syncLoading: false,
      query: '',
      data: null,
      page: 1,
      tableData: [],
      new_association_dialog_visible: null,
      new_association_name: null,
      association_selected: {
        name: '',
        id: null,
      },
      refreshData: null,
      new_tag_association_modal_visible: false,
      is_editing: false,
      mapping_names: [],
      name: '',
      data_changed: false,
      deleteDataMapping: false,
      mappingTypes,
    };
  },

  validations() {
    return {
      name: {
        valueNotInArray: this.contains(),
      },
    };
  },

  mounted() {
    EventBus.$on('new_tag_modal_mapping.close', () => {
      this.new_tag_association_modal_visible = false;
    });
    EventBus.$on('new_tag_modal_mapping.save', (payload) => {
      this.fetchDataTypes(this.type, this.query, this.page);
      this.$router.push({
        name: 'franchise mapping point',
        params: { type: this.activeType, id: payload.type_id },
      });
    });
    EventBus.$on('delete_association_modal.close', () => {
      this.deleteDataMapping = false;
    });
    EventBus.$on('deleted_franchise_mapping', () => {
      this.resetSelection();
    });
  },
  beforeUnmount() {
    EventBus.$off('new_tag_modal_mapping.close');
    EventBus.$off('new_tag_modal_mapping.save');
  },
  created() {
    if (this.associationSelectedId) {
      this.activeType = this.type;
      this.association_selected.id = parseInt(this.associationSelectedId);
    }
    this.fetchDataTypes();
  },
  methods: {
    handleDataChanged(hasChanged) {
      this.data_changed = hasChanged;
    },
    contains() {
      return (value) => {
        const mappingsWithoutCurrentAssociation = this.mapping_names.filter(
          (item) => item !== this.association_selected.name
        );
        return !mappingsWithoutCurrentAssociation.includes(value.toLowerCase());
      };
    },
    deleteAssociation() {
      this.deleteDataMapping = true;
    },
    toggleItem(type) {
      this.confirmUnsavedChanges()
        .then(() => {
          this.changeTab(type);
        })
        .catch(() => {});
    },
    changeTab(type) {
      this.activeType = type;
      this.name = '';
      this.data_changed = false;

      if (this.association_selected) {
        this.association_selected = null;
      }
      this.$router.push({
        name: 'franchise mapping type',
        params: { tab: tabToSlug('franchise_mapping'), type: this.activeType },
      });
      this.query = '';
    },
    async fetchDataTypes(type = '') {
      this.loading = true;
      this.syncLoading = true;
      try {
        const response = (await getVendorDataTypes(type)) ?? {};
        if (response.types) {
          this.available_mapping_types = response.types;
        }
        if (!this.type) {
          this.activeType = this.available_mapping_types[0];
        }
        if (response.parent_data) {
          this.mapping_names = (response.parent_data ?? [])?.map((m) => m.name);
        }
        this.loading = false;
        this.syncLoading = false;
      } catch (error) {
        this.loading = false;
        this.syncLoading = false;
        this.$message({ type: 'error', message: error });
      }
    },
    async addNewAssociation() {
      const payload = {
        vendor: this.$store.getters.contextAccount.active_vendors[0],
        name: this.new_association_name,
        type: this.activeType,
      };

      this.loading = true;
      try {
        const response = await addVendorDataPoint(payload);
        this.new_association_name = null;
        this.$message({ type: 'success', message: response });
        this.fetchDataTypes(this.type, this.query, this.page);
        this.loading = false;
        this.new_association_dialog_visible = false;
        this.$router.push({
          name: 'franchise mapping point',
          params: { type: this.activeType, id: response.type_id },
        });
        this.is_editing = false;
      } catch (error) {
        this.loading = false;
        this.new_association_dialog_visible = false;
        this.$message({ type: 'error', message: error });
      }
    },
    resetSelection() {
      this.association_selected = null;
      this.$router.push({
        name: 'franchise mapping type',
        params: { tab: tabToSlug('franchise_mapping'), type: this.activeType },
      });
    },
    async fetchMappedDataPointAssociationData(type, type_id) {
      this.loading = true;
      try {
        const response = await getFranchiseAccountChildData(type, type_id);
        this.refreshData = response;
        return response;
      } catch (err) {
        this.loading = false;
        this.$message({ type: 'error', message: err });
      }
    },
    toggleEditValue() {
      this.is_editing = !this.is_editing;

      if (this.is_editing && this.name === '')
        this.name = this.association_selected.name;
    },
    async saveAssociationName() {
      this.is_editing = false;

      this.loading = true;
      try {
        if (this.data_changed) {
          this.$refs.franchiseMappingAssociation.saveEquivalents();

          this.data_changed = false;
        }

        if (this.hasChanges) {
          const body = {
            franchise_name: this.name,
            type_id: this.associationSelectedId,
            type: this.type,
          };

          const response = await updateFranchiseMappings(body);
          this.new_association_name = null;

          this.association_selected.name = this.name;
          this.name = '';
          this.$message({ type: 'success', message: response });
          this.fetchDataTypes(this.type, this.query, this.page);
          this.loading = false;
        }
      } catch (error) {
        this.loading = false;
        this.$message({ type: 'error', message: error });
      }
    },
    updateMappingNames(data) {
      this.mapping_names = data;
    },
    confirmLeave(next) {
      this.confirmUnsavedChanges()
        .then(() => {
          next();
        })
        .catch(() => {
          next(false);
        });
    },
    confirmUnsavedChanges() {
      if (this.hasChanges || this.data_changed) {
        return this.$confirm(
          'Are you sure you want to leave?',
          'Unsaved changes',
          {
            confirmButtonText: 'Leave',
            cancelButtonText: 'Stay',
            type: 'warning',
          }
        );
      }

      return Promise.resolve();
    },
  },
  computed: {
    singularAndCapitalize() {
      let word = (this.activeType ?? '').replaceAll('_', ' ');
      word = word
        .toLowerCase()
        .split(' ')
        .map((s) => s.charAt(0).toUpperCase() + s.substring(1))
        .join(' ');
      const singular = this.$filters.singularize(word);
      const capitalized = singular.charAt(0).toUpperCase() + singular.slice(1);

      return capitalized;
    },
    capitalizeType() {
      let word = (this.activeType ?? '').replaceAll('_', ' ');
      word = word
        .toLowerCase()
        .split(' ')
        .map((s) => s.charAt(0).toUpperCase() + s.substring(1))
        .join(' ');
      const capitalized = word.charAt(0).toUpperCase() + word.slice(1);
      return capitalized;
    },
    selectedAssociationExists() {
      if (this.association_selected?.id) {
        return true;
      }
      return false;
    },
    selectedAssociationName() {
      return this.association_selected?.name;
    },
    hasChanges() {
      return this.name !== '' && this.name !== this.association_selected.name;
    },
    showSegmentCallout() {
      return !this.selectedAssociationExists && this.activeType === 'segments';
    },
  },

  watch: {
    associationSelectedId: function () {
      this.association_selected = {
        name: '',
        id: this.associationSelectedId || null,
      };
    },
    activeType() {
      this.query = '';
    },
    selectedAssociationExists() {
      this.query = '';
    },
  },
};
</script>

<style lang="scss" scoped>
.bb-card + .bb-card {
  margin-top: 2rem;
}
.sidebar {
  width: 200px;
  background-color: #ffffff;
  min-width: 200px;
  padding-top: 8px;
  border-left: 1px solid #ebeef5;
}
.mapping-data {
  display: flex;
  background: #f8f9fa;
  margin: 0;
  flex-direction: column;
  width: 100%;
  padding: 80px 100px 80px 100px;
  max-width: 1242px;
}
.franchise-data {
  display: flex;
  min-height: 100vh;
}
.sidebar-item {
  padding: 14px 0px 14px 24px;
  color: #6a6d7d;
  font-weight: 400;
  font-size: 14px;
  line-height: 20px;
  &:hover {
    background-color: #fef6f4;
    cursor: pointer;
  }
}
.item-active {
  padding: 14px 0px 14px 24px;
  background-color: #fef6f4;
  border-right: solid 4px #f44e27;
  color: #272431;
  font-weight: 400;
  font-size: 14px;
  line-height: 20px;
}
.mapping-title {
  color: #272431;
  font-weight: 600;
  font-size: 24px;
  line-height: 32px;
}

.mapping-header {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
}

.mapping-header-column {
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}
.mapping-data-type-back-link {
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  color: #6a6d7d;
  margin-bottom: 8px;
}
.back-spacer {
  margin-left: 12px;
  margin-right: 12px;
}

.center {
  width: 100%;
  display: flex;
  justify-content: center;
}

.text-error {
  color: var(--xpl-color-red-700);
}

.helper-text-wrapper {
  display: flex;
  align-items: center;
  gap: 5px;
}

.deleteAssosiation {
  white-space: normal;
  color: var(--xpl-color-text-warning-lm);
  &:hover {
    border-color: var(--xpl-color-text-warning-lm);
  }
}

.buttonWrapper {
  display: flex;
  flex-direction: row;
  gap: 10px;
}
</style>
