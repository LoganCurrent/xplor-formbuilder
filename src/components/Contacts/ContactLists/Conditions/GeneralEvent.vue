<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">1</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        Do you want to find all contacts who have or do not have this event?
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 2rem">
      <div class="bb-col" style="margin-left: 8.33%">
        <ApolloChoicelist
          v-model="have"
          name="have"
          :choices="[
            { label: 'Contacts who have', value: true },
            { label: 'Contacts who do not have', value: false },
          ]"
        />
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1.25rem">
        <div class="bb-col" style="width: 8.33%">
          <span class="step-circle">2</span>
        </div>
        <div style="width: 91.67%" class="v2__heading bb-col">
          When did the contacts {{ !have ? 'not ' : '' }}make this event?
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 1.5rem">
        <div class="bb-col" style="margin-left: 8.33%">
          <ApolloChoicelist
            v-model="timeframe"
            name="timeframe"
            :choices="[
              { label: 'All Time', value: 'all' },
              { label: 'Around static date(s)', value: 'absolute' },
              { label: 'A relative time frame', value: 'relative' },
            ]"
          />
        </div>
      </div>

      <div class="bb-row" v-if="timeframe === 'absolute'">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <ApolloChoicelist
              v-model="comparison"
              name="comparison"
              :choices="[
                { label: 'Before', value: 'before' },
                { label: 'Between', value: 'between' },
                { label: 'After', value: 'after' },
              ]"
            />

            <div class="block" v-if="comparison && comparison !== 'between'">
              <ApolloInputDate v-model="dates" placeholder="Pick a date" />
            </div>

            <div class="block" v-if="comparison && comparison === 'between'">
              <ApolloInputDate v-model="dates" mode="range" />
            </div>
          </div>
        </div>
      </div>

      <div class="bb-row" v-if="timeframe === 'relative'">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <ApolloChoicelist
              v-model="comparison"
              name="comparison"
              :choices="[
                { label: 'At least', value: 'more' },
                { label: 'Within the last', value: 'within' },
                { label: 'Exactly', value: 'exactly' },
              ]"
            />
            <div class="block" style="display: flex; align-items: center">
              <ApolloNumberInput
                :min="0"
                v-model="relative_days"
                :showControls="true"
              />
              &nbsp;days<span v-if="comparison && comparison !== 'within'"
                >&nbsp;ago</span
              >.
            </div>
          </div>
        </div>
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1.25rem">
        <div class="bb-col" style="width: 8.33%">
          <span class="step-circle">3</span>
        </div>
        <div style="width: 91.67%" class="v2__heading bb-col">
          Which events would you like to filter on?
        </div>
      </div>

      <div class="bb-row">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <ApolloSelect
            style="width: 100%"
            v-model="selected_event_names"
            mode="multi"
            filterable
            collapse
            placeholder="Event Name(s)"
            :choices="eventNameChoices"
          />
        </div>
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1.25rem">
        <div class="bb-col" style="width: 8.33%">
          <span class="step-circle">4</span>
        </div>
        <div style="width: 91.67%" class="v2__heading bb-col">
          Were these events cancelled?
        </div>
      </div>

      <div class="bb-row">
        <div class="bb-col" style="margin-left: 8.33%">
          <ApolloChoicelist
            v-model="cancelled"
            name="cancelled"
            :choices="[
              { label: 'Yes', value: true },
              { label: 'No', value: false },
            ]"
          />
        </div>
      </div>
    </div>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="
        $store.getters.featureFlags.newCustomAutomationSegment && cancelProps
      "
    />
    <BBForm v-else>
      <BBFormItem>
        <ApolloButton variant="primary" @click="commitCondition"
          >Save this condition</ApolloButton
        >
      </BBFormItem>
    </BBForm>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['condition', 'editedRule', 'enrollment', 'goalList', 'cancelProps'],
  components: {
    SidebarFooter,
  },

  data() {
    return {
      cancelled: false,
      have: true,
      timeframe: 'all',
      comparison: null,
      relative_days: 1,
      dates: null,
      event_names: [],
      selected_event_names: [],
    };
  },
  created() {
    this.fetchEventNames();

    if (this.editedRule) {
      this.have = this.editedRule.have;
      this.timeframe = this.editedRule.timeframe;
      this.comparison = this.editedRule.comparison;
      this.relative_days = this.editedRule.relative_days;
      this.cancelled = this.editedRule.cancelled;
      this.selected_event_names = this.editedRule.event_names;

      if (this.editedRule.end_date) {
        this.dates = [this.editedRule.start_date, this.editedRule.end_date];
      } else {
        this.dates = this.editedRule.start_date;
      }
    }
  },
  watch: {
    timeframe(_, oldValue) {
      if (
        this.$store.getters.featureFlags.newCustomAutomationSegment &&
        oldValue !== 'all'
      ) {
        this.comparison = null;
      }
    },
  },
  computed: {
    eventNameChoices() {
      return this.event_names.map((name) => ({
        label: name,
        value: name,
      }));
    },
    isSaveButtonDisabled() {
      if (
        !this.$store.getters.featureFlags.newCustomAutomationButtonVisibility
      ) {
        return false;
      }
      const hasAbsoluteTimeframeWithoutRequiredData =
        this.timeframe === 'absolute' && (!this.comparison || !this.dates);
      const hasRelativeTimeframeWithoutComparison =
        this.timeframe === 'relative' && !this.comparison;

      return (
        hasAbsoluteTimeframeWithoutRequiredData ||
        hasRelativeTimeframeWithoutComparison
      );
    },
    saveProps() {
      return {
        label: 'Save Condition',
        isVisible: true,
        disabled: this.isSaveButtonDisabled,
        onClick: this.commitCondition,
      };
    },
  },

  methods: {
    fetchEventNames() {
      api
        .getCustomEventNames()
        .then((response) => {
          this.event_names = response.names;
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
        cancelled: this.cancelled,
        have: this.have,
        timeframe: this.timeframe,
        comparison: this.comparison,
        relative_days: this.relative_days,
        start_date: Array.isArray(this.dates) ? this.dates[0] : this.dates,
        end_date: Array.isArray(this.dates) ? this.dates[1] : null,
        event_names: this.selected_event_names,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.options {
  padding: 1.25rem;
  background-color: #f5f8fb;
}
</style>
