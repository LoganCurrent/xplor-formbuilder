<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Reply Details</div>

    <form @submit.prevent>
      Any contact who sent an SMS containing the following keyword
      <div class="form-group">
        <label>Reply Keyword</label>
        <input
          type="text"
          v-model="keyword"
          class="form-control"
          placeholder="Keyword"
        />
        <div class="small text-muted">
          The spelling has to be correct. Case insensitive.
        </div>
      </div>
    </form>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="
        $store.getters.featureFlags.newCustomAutomationSegment && !!cancelProps
      "
    />
    <button
      v-else
      type="button"
      class="xpl-button xpl-button--primary"
      @click="commitCondition"
      :disabled="!keyword"
    >
      Save this condition
    </button>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['condition', 'editedRule', 'cancelProps'],
  components: {
    SidebarFooter,
  },

  data() {
    return {
      keyword: '',
    };
  },
  computed: {
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: !this.keyword,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  created() {
    if (this.editedRule) {
      this.keyword = this.editedRule.keyword;
    }
  },
  methods: {
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        keyword: this.keyword,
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

.dates .date {
  display: flex;
}

.dates span {
  margin-right: 0.5rem;
  margin-left: 0.5rem;
}

button {
  margin-top: 1rem;
}
</style>
