<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Index Details</div>

    <form @submit.prevent>
      <div class="form-group">
        <label>Get all contacts who are assigned the following index(es)</label>
        <div class="multiselect-block">
          <ApolloFilterableSelect
            v-model="selected_indexes"
            :choices="indexChoices"
            placeholder="Select indexes"
            value-key="id"
            mode="multi"
          />
        </div>
      </div>
    </form>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="$store.getters.featureFlags.newCustomAutomationSegment"
    />
    <div class="form-group" v-else>
      <button
        type="button"
        class="xpl-button xpl-button--primary"
        @click="commitCondition"
        :disabled="!selected_indexes.length"
      >
        Save this condition
      </button>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['condition', 'editedRule', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  data() {
    return {
      selected_indexes: [],
      available_indexes: [],
    };
  },
  created() {
    this.fetchIndexes();

    if (this.editedRule) {
      this.selected_indexes = this.editedRule.selected_indexes;
    }
  },
  computed: {
    indexChoices() {
      return this.available_indexes.map((idx) => ({
        label: `${idx.name} - ${idx.value}`,
        value: idx,
      }));
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: !this.selected_indexes.length,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  methods: {
    fetchIndexes() {
      api
        .getMindbodyIndexes()
        .then((response) => {
          this.available_indexes = response.indexes;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        selected_indexes: this.selected_indexes,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.sidebar-inner {
  padding-bottom: 5rem;
  min-height: 70vh;
}
.form-group {
  margin-top: 1.5rem;
  width: 100%;
}

.dates {
  display: flex;
  align-items: center;
}

.dates span {
  margin-right: 0.5rem;
  margin-left: 0.5rem;
}

button {
  margin-top: 1rem;
}
</style>
