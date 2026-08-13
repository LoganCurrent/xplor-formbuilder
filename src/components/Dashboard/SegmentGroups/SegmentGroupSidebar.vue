<template>
  <div>
    <div
      data-testid="segment-group-sidebar-wrapper"
      :class="'content segment-group-sidebar'"
      v-if="showSidebar"
      @click.self="handleOutsideClick"
    >
      <SidebarHeader :onClose="handleClose" title="Add segment group" />

      <div v-if="isLoadingGroups" class="loader">
        <BBLoader width="16px" height="16px" />
      </div>

      <div v-else class="segment-group-sidebar-content">
        <div class="form-container">
          <button
            class="xpl-button xpl-button--primary create-segment-group-button"
            @click="toggleAddSegmentGroupForm"
            v-if="!showAddSegmentGroupForm"
          >
            <ApolloIcon icon="plus" class="segment-card__icon" />Create segment
            group
          </button>

          <AddSegmentGroupForm
            v-if="showAddSegmentGroupForm"
            :fetchListGroups="fetchListGroups"
            :showAddSegmentGroupForm="showAddSegmentGroupForm"
            @closeAddSegmentGroupForm="toggleAddSegmentGroupForm"
          />
        </div>
        <div class="segment-groups-container">
          <div
            class="xpl-data-card segment-group"
            v-for="group in listSegmentGroups"
            :key="group.id"
          >
            <xpl-checkbox
              @change="handleGroupSelect(group.id)"
              :checked="selectedGroups[group.id]"
            >
              {{ group.name }}
            </xpl-checkbox>
          </div>
        </div>

        <div class="button-container">
          <button class="xpl-button xpl-button--secondary" @click="handleClose">
            Cancel
          </button>
          <button
            class="xpl-button xpl-button--primary"
            @click="handleAddSegmentGroup"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import SidebarHeader from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarHeader.vue';
import AddSegmentGroupForm from './AddSegmentGroupForm.vue';

export default {
  props: ['add_condition', 'isLoading', 'onClose', 'onAddComplete'],
  components: { SidebarHeader, AddSegmentGroupForm },

  data() {
    return {
      listSegmentGroups: [],
      selectedGroups: [],
      isLoadingGroups: false,
      showAddSegmentGroupForm: false,
    };
  },
  methods: {
    toggleAddSegmentGroupForm() {
      this.showAddSegmentGroupForm = !this.showAddSegmentGroupForm;
    },
    fetchListGroups() {
      this.isLoadingGroups = true;
      api
        .getTags('type=list&sort_by=name&sort=ASC')
        .then((response) => {
          this.listSegmentGroups = response.tags.filter(
            (group) => !group.metadata?.is_key_tag
          );
          this.selectedGroups = response.tags.reduce((acc, group) => {
            const isKeyTag = group.metadata?.is_key_tag;
            if (!isKeyTag) {
              acc[group.id] = isKeyTag;
            }
            return acc;
          }, {});
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          this.isLoadingGroups = false;
        });
    },
    handleClose() {
      this.onClose?.();
    },
    handleOutsideClick(event) {
      if (event.target === event.currentTarget) {
        this.handleClose();
      }
    },
    handleGroupSelect(groupId) {
      this.selectedGroups[groupId] = !this.selectedGroups[groupId];
    },

    async handleAddSegmentGroup() {
      try {
        const { visible, hidden } = Object.entries(this.selectedGroups).reduce(
          (acc, [groupId, isKeyTag]) => {
            if (isKeyTag) {
              acc.visible.push(groupId);
            } else {
              acc.hidden.push(groupId);
            }
            return acc;
          },
          { visible: [], hidden: [] }
        );
        await api.updateDashboard({
          visible_ids: visible,
          hidden_ids: hidden,
        });
        if (this.onAddComplete) {
          this.onAddComplete();
        } else {
          this.handleClose();
        }
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
  },
  computed: {
    showSidebar() {
      return true;
    },
  },
  mounted() {
    this.fetchListGroups();
  },
};
</script>

<style scoped lang="scss">
@import 'src/scss/global/_variables.scss';

.content {
  position: fixed;
  right: 0;
  top: 0;
  z-index: 1101;
}

.segment-group {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  max-width: 100%;
  border: 1px solid #e1e2e8;
  border-radius: 0.5rem;
  align-items: center;

  ::v-deep(.xpl-label) {
    margin-bottom: 0;
    padding-bottom: 0;
  }
}

.xpl-checkbox-radio-container {
  display: flex;
  align-items: center;
  margin: 0;
}

.segment-group-sidebar {
  width: 37.5rem;
  height: 100vh;
  background-color: #fff;
  border-radius: 0;
  overflow-x: hidden;
  overflow-y: hidden;
  box-shadow:
    4px 0px 6px -2px rgba(0, 0, 0, 0.05),
    -10px 0px 15px -3px rgba(0, 0, 0, 0.1);
}

.loader {
  display: flex;
  gap: 12px;

  justify-content: center;
  align-items: center;
  flex-direction: column;
  height: 100vh;
  width: 100%;
  font-weight: 500;
  font-size: 1rem;
  color: var(--xpl-color-gray-400);
}

.segment-group-sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: var(--xpl-size-font-title-3);
  font-weight: 600;
  padding: 1rem;
}

.close-button {
  border: none;
  color: #000;
  cursor: pointer;
  font-size: 1.5rem;
  background-color: #fff;
  width: 2.5rem;
  height: 2.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: background-color 0.2s ease;

  &:hover {
    background-color: var(--xpl-color-gray-100);
  }
}

.form-container {
  width: 100%;
  margin-bottom: 1rem;
}

.segment-groups-container {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-height: calc(100vh - 250px);
  overflow-y: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.segment-group-sidebar-content {
  height: 100vh;
  border-top: 1px solid var(--xpl-color-gray-200);
  padding: 1rem;
}

.sidebar-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  position: relative;
}

.button-container {
  margin-top: auto;
  width: 100%;
  padding: 1.55rem;
  padding-left: 0;
  display: flex;
  gap: 1rem;
  justify-content: flex-start;
  position: absolute;
  bottom: 0;
}

.xpl-button {
  min-width: 118px;

  &.create-segment-group-button {
    width: 100%;
  }
}
</style>
