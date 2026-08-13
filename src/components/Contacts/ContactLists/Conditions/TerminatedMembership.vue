<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Membership Type</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="type_filtering"
          label="Any type of membership"
          value="all"
          :checked="type_filtering === 'all'"
          @change="type_filtering = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="type_filtering"
          label="Only the following memberships"
          value="specific"
          :checked="type_filtering === 'specific'"
          @change="type_filtering = $event"
        />
      </div>

      <div class="options-inner" v-if="type_filtering === 'specific'">
        <div class="form-group">
          <label>Membership Type</label>
          <div class="multiselect-block">
            <ApolloFilterableSelect
              v-model="membership_type"
              :choices="membershipTypeChoices"
              placeholder="Select a type"
              value-key="id"
              mode="multi"
            />
          </div>
        </div>
      </div>
    </form>

    <div class="condition-banner" v-if="!enrollment">Timeframe</div>

    <form @submit.prevent v-if="!enrollment">
      <div class="form-group">
        <ApolloRadio
          name="timeframe_terminated"
          label="Around specific dates"
          description="Select before, after, or between static dates. e.g. After July 27th 2018"
          value="absolute"
          :checked="timeframe === 'absolute'"
          @change="setTerminatedTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'absolute'">
        <div class="form-inline">
          <label>Membership terminated</label>&nbsp;
          <ApolloSelect
            v-model="comparison"
            :choices="comparisonDateChoices"
            placeholder="Select a comparison"
            value-key="value"
            style="max-width: 13rem; min-width: 13rem; width: 13rem"
          />
        </div>

        <div class="dates" v-if="comparison && timeframe === 'absolute'">
          <div class="date">
            <ApolloInputDate
              v-model="dates.start"
              placeholder="Pick a date"
              date-format="m-d-Y"
            />
          </div>
          <span v-if="comparison.value === 'between'">&nbsp;and&nbsp;</span>
          <div class="date" v-if="comparison.value === 'between'">
            <ApolloInputDate
              v-model="dates.end"
              placeholder="Pick a date"
              date-format="m-d-Y"
            />
          </div>
        </div>
      </div>

      <div class="form-group">
        <ApolloRadio
          name="timeframe_terminated"
          label="Relative to today"
          description="Select at least, less than, or exactly a number of days ago. This is a moving window of time. e.g. Within the last 10 days."
          value="relative"
          :checked="timeframe === 'relative'"
          @change="setTerminatedTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'relative'">
        <div class="form-inline">
          Every contact who had their membership expire&nbsp;
          <ApolloSelect
            v-model="comparison"
            :choices="comparisonNumberChoices"
            placeholder="Select a comparison"
            value-key="value"
            style="max-width: 13rem; min-width: 13rem; width: 13rem"
          />
          &nbsp;
          <input
            type="number"
            name="relative_days"
            v-model.number="relative_days"
            class="form-control"
            min="0"
            style="display: inline-block; width: 5rem"
            :disabled="!comparison"
          />&nbsp; days<span v-if="comparison && comparison.value !== 'within'"
            >&nbsp;ago</span
          >.
        </div>
      </div>

      <div class="form-group">
        <ApolloRadio
          name="timeframe_terminated"
          label="All Time"
          description="Select at least, less than, or exactly a number of days ago. This is a moving window of time. e.g. Within the last 10 days."
          value="all"
          :checked="timeframe === 'all'"
          @change="setTerminatedTimeframe"
        />
      </div>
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
      v-if="$store.getters.featureFlags.newCustomAutomationSegment"
    />
    <div class="form-group" v-else>
      <button
        type="button"
        class="xpl-button xpl-button--primary"
        @click="commitCondition"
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
  props: ['locations', 'condition', 'editedRule', 'enrollment', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  computed: {
    membershipTypeChoices() {
      return this.membership_types.map((t) => ({ label: t.type, value: t }));
    },
    comparisonDateChoices() {
      return this.comparisons_date.map((c) => ({ label: c.label, value: c }));
    },
    comparisonNumberChoices() {
      return this.comparisons_number.map((c) => ({ label: c.label, value: c }));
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
        onClick: this.commitCondition,
      };
    },
  },
  data() {
    return {
      event_type: 'expired',
      type_filtering: 'all',
      membership_type: null,
      membership_types: [],
      timeframe: 'all',
      comparison: null,
      relative_days: 0,
      comparisons_date: [
        {
          label: 'After',
          value: 'after',
        },
        {
          label: 'Before',
          value: 'before',
        },
        {
          label: 'Between',
          value: 'between',
        },
      ],
      comparisons_number: [
        {
          label: 'At least',
          value: 'more',
        },
        {
          label: 'Within the last',
          value: 'within',
        },
        {
          label: 'Exactly',
          value: 'exactly',
        },
      ],
      dates: {
        start: '',
        end: '',
      },
      misc_filtering: false,
      location: null,
    };
  },
  created() {
    this.fetchMembershipData();

    if (this.editedRule) {
      this.event_type = this.editedRule.event_type;
      this.type_filtering = this.editedRule.type_filtering;
      this.membership_type = this.editedRule.membership_type;
      this.timeframe = this.editedRule.timeframe;
      this.relative_days = this.editedRule.relative_days;

      if (this.timeframe === 'relative') {
        this.comparison = this.comparisons_number.filter(
          (c) => c.value === this.editedRule.comparison
        )[0];
      }
      if (this.timeframe === 'absolute') {
        this.comparison = this.comparisons_date.filter(
          (c) => c.value === this.editedRule.comparison
        )[0];
      }

      this.dates.start = this.editedRule.start_date;
      this.dates.end = this.editedRule.end_date;

      this.misc_filtering = this.editedRule.misc.filtering;
      if (this.misc_filtering) {
        this.location = this.locations.filter(
          (l) => l.location_id === this.editedRule.misc.location
        )[0];
      }
    }
  },
  methods: {
    setTerminatedTimeframe(value) {
      this.timeframe = value;
      this.comparison = null;
    },
    fetchMembershipData() {
      api
        .getMindbodyMemberships()
        .then((response) => {
          this.membership_types = response.membership_types;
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
        event_type: this.event_type,
        type_filtering: this.type_filtering,
        membership_type: this.membership_type,
        timeframe: this.timeframe,
        relative_days: this.relative_days,
        comparison: this.comparison ? this.comparison.value : null,
        start_date: this.dates.start,
        end_date: this.dates.end,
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
