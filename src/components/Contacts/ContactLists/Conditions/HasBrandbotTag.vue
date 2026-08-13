<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Event Qualifier</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="has_tag"
          label="Has specific tag(s)"
          description="Get contacts who are assigned specific tag(s)."
          :value="true"
          :checked="has_tag"
          @change="has_tag = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="has_tag"
          label="Does not have specific tag(s)"
          description="Get contacts who are not assigned specific tag(s)."
          :value="false"
          :checked="has_tag === false"
          @change="has_tag = $event"
        />
      </div>
    </form>

    <div class="condition-banner">Tag Details</div>

    <form @submit.prevent>
      <div class="form-group">
        <label>Get all contacts who are tagged with the following tag(s)</label>
        <div class="multiselect-block">
          <ApolloFilterableSelect
            v-model="selected_tags"
            :choices="tagChoices"
            placeholder="Select tags"
            value-key="id"
            mode="multi"
          />
        </div>
      </div>
    </form>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="
        $store.getters.featureFlags.newCustomAutomationSegment && cancelProps
      "
    />
    <div class="form-group" v-else>
      <button
        type="button"
        class="xpl-button xpl-button--primary"
        @click="commitCondition"
        :disabled="!selected_tags.length"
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
      has_tag: true,
      selected_tags: [],
      tags: [],
    };
  },
  computed: {
    tagChoices() {
      return this.tags.map((t) => ({ label: t.name, value: t }));
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: !this.selected_tags?.length,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  created() {
    this.fetchTags();

    if (this.editedRule) {
      this.has_tag = this.editedRule.has_tag;
      this.selected_tags = this.editedRule.selected_tags;
    }
  },
  methods: {
    fetchTags() {
      api
        .getCustomTags()
        .then((response) => {
          this.tags = response.tags;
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
        has_tag: this.has_tag,
        selected_tags: this.selected_tags,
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
