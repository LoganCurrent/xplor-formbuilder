<template>
  <div
    :class="{
      'sidebar-inner': true,
      old: !$store.getters.featureFlags.newCustomAutomationSegment,
    }"
  >
    <div class="condition-banner">Milestone Visit Details</div>
    <form @submit.prevent class="form-inline" v-if="!enrollment">
      Any contact who has visited&nbsp;
      <ApolloSelect
        v-model="comparison_visit"
        :choices="comparisonVisitChoices"
        placeholder="Select a comparison"
        value-key="value"
        style="min-width: 13rem; width: 13rem; max-width: 13rem"
      />
      <input
        type="number"
        name="visit_number"
        v-model.number="visit_number_start"
        class="form-control"
        min="0"
        style="display: inline-block; width: 5rem"
        :disabled="!comparison_visit"
      /><span v-if="comparison_visit && comparison_visit.value === 'between'">
        &nbsp;and&nbsp;<input
          type="number"
          name="visit_number"
          v-model.number="visit_number_end"
          class="form-control"
          min="0"
          style="display: inline-block; width: 5rem" /></span
      >&nbsp;times.
    </form>

    <form @submit.prevent class="form-inline" v-if="enrollment">
      Enroll any contact who has
      <ApolloSelect
        v-model="comparison_visit"
        :choices="comparisonVisitChoices"
        placeholder="Select a comparison"
        value-key="value"
      />

      <input
        type="number"
        name="visit_number"
        v-model.number="visit_number_start"
        class="form-control"
        min="0"
        style="display: inline-block; width: 5rem"
      /><span v-if="comparison_visit && comparison_visit.value === 'between'">
        and
        <input
          type="number"
          name="visit_number"
          v-model.number="visit_number_end"
          class="form-control"
          min="0"
          style="display: inline-block; width: 5rem"
      /></span>
      visits ever.
    </form>

    <div class="condition-banner">Location and Site ID (Optional)</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="misc_filtering"
          label="Select all locations and Site IDs"
          :value="false"
          :checked="misc_filtering === false"
          @change="misc_filtering = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="misc_filtering"
          label="Select specific locations or Site IDs"
          :value="true"
          :checked="misc_filtering === true"
          @change="misc_filtering = $event"
        />
      </div>
      <div class="options-inner" v-if="misc_filtering">
        <div class="form-group">
          <label class="form-control-label">Location</label>
          <div class="multiselect-block">
            <ApolloSelect
              v-model="location"
              :choices="locationChoices"
              placeholder="All Locations"
              value-key="location_id"
            />
          </div>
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
        :disabled="!comparison_visit || visit_number_start === null"
      >
        Save this condition
      </button>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['locations', 'condition', 'editedRule', 'enrollment', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  computed: {
    comparisonVisitChoices() {
      return this.comparisons_visit.map((c) => ({ label: c.label, value: c }));
    },
    locationChoices() {
      return (this.locations || []).map((l) => ({
        label: l.location_name,
        value: l,
      }));
    },
    saveProps() {
      return {
        label: 'Save Condition',
        isVisible: true,
        disabled:
          !this.comparison_visit ||
          this.visit_number_start === null ||
          this.visit_number_start < 0 ||
          (this.misc_filtering && !this.location),
        onClick: this.commitCondition,
      };
    },
  },
  data() {
    return {
      visit_number_start: null,
      visit_number_end: null,
      comparisons_visit: [
        {
          label: 'At least',
          value: 'more',
        },
        {
          label: 'Less than',
          value: 'less',
        },
        {
          label: 'Exactly',
          value: 'exactly',
        },
        {
          label: 'Between',
          value: 'between',
        },
      ],
      comparison_visit: null,
      misc_filtering: false,
      location: null,
    };
  },
  created() {
    if (this.editedRule) {
      this.visit_number_start = this.editedRule.visit_number_start;
      this.visit_number_end = this.editedRule.visit_number_end;
      this.comparison_visit = this.comparisons_visit.filter(
        (c) => c.value === this.editedRule.comparison_visit
      )[0];

      this.misc_filtering = this.editedRule.misc
        ? this.editedRule.misc.filtering
        : false;
      if (this.misc_filtering) {
        this.location = this.locations.filter(
          (l) => l.location_id === this.editedRule.misc.location
        )[0];
      }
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
        visit_number_start: this.visit_number_start,
        visit_number_end: this.visit_number_end,
        comparison_visit: this.comparison_visit
          ? this.comparison_visit.value
          : null,
        misc: {
          filtering: this.misc_filtering,
          location: this.location ? this.location.location_id : null,
          site_id: null,
        },
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.sidebar-inner {
  padding-bottom: 5rem;
  width: 100%;
  &.old {
    position: relative;
  }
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
