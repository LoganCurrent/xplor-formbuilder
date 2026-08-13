<template>
  <div class="sidebar-inner" style="width: 100%">
    <span class="pill pill-default text-uppercase">Beta</span>
    <div class="condition-banner">Event Qualifier</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="in_funnel_stage"
          label="Contact is in a Funnel Stage"
          description="Get Contacts who are currently in the selected Funnel Stage"
          :value="true"
          :checked="in_funnel_stage"
          @change="in_funnel_stage = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="in_funnel_stage"
          label="Contact is not in a Funnel Stage"
          description="Get Contacts who are currently not in the selected Funnel Stage"
          :value="false"
          :checked="in_funnel_stage === false"
          @change="in_funnel_stage = $event"
        />
      </div>
    </form>

    <div class="condition-banner">Funnel Details</div>

    <form @submit.prevent>
      <div class="form-group">
        <label
          >Get contacts who are{{ in_funnel_stage ? '' : ' not' }} in the
          following Funnel Stage(s)</label
        >
        <div class="multiselect-block">
          <ApolloFilterableSelect
            v-model="selected_funnels"
            :choices="funnelChoices"
            placeholder="Select Funnel Stage(s)"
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
        $store.getters.featureFlags.newCustomAutomationSegment && !!cancelProps
      "
    />
    <div class="form-group" v-else>
      <button
        type="button"
        class="xpl-button xpl-button--primary"
        @click="commitCondition"
        :disabled="!selected_funnels.length"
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
  computed: {
    funnelChoices() {
      return this.funnels.map((f) => ({
        label: `${f.stage} - ${f.funnel}`,
        value: f,
      }));
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: !this.selected_funnels.length,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  data() {
    return {
      in_funnel_stage: true,
      selected_funnels: [],
      funnels: [],
    };
  },
  created() {
    this.fetchFunnels();

    if (this.editedRule) {
      this.in_funnel_stage = this.editedRule.in_funnel_stage;
      this.selected_funnels = this.editedRule.selected_funnels;
    }
  },
  methods: {
    fetchFunnels() {
      api
        .funnelsWithStages()
        .then((response) => {
          this.funnels = response.funnels;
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
        in_funnel_stage: this.in_funnel_stage,
        selected_funnels: this.selected_funnels,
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

button {
  margin-top: 1rem;
}
</style>
