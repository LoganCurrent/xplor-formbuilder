<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">1</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        When did the contacts create their profile?
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1rem">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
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
              v-model="time_comparison"
              name="time_comparison"
              :choices="[
                { label: 'Before', value: 'before' },
                { label: 'Between', value: 'between' },
                { label: 'After', value: 'after' },
              ]"
            />

            <div
              class="block"
              v-if="time_comparison && time_comparison !== 'between'"
            >
              <ApolloInputDate v-model="dates" placeholder="Pick a date" />
            </div>

            <div
              class="block"
              v-if="time_comparison && time_comparison === 'between'"
            >
              <ApolloInputDate v-model="dates" mode="range" />
            </div>
          </div>
        </div>
      </div>

      <div class="bb-row" v-if="timeframe === 'relative'">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <ApolloChoicelist
              v-model="time_comparison"
              name="time_comparison"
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
              &nbsp; days<span
                v-if="time_comparison && time_comparison !== 'within'"
                >&nbsp;ago</span
              >.
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">2</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        What source type should the contacts have?
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1rem">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <ApolloChoicelist
            v-model="type_filtering"
            name="type_filtering"
            :choices="[
              { label: 'Any', value: 'any' },
              { label: 'Specific source type(s)', value: 'specific' },
            ]"
          />
        </div>
      </div>

      <div class="bb-row" v-if="type_filtering === 'specific'">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <BBForm>
              <label>Source Type(s)</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="source_types"
                  mode="multi"
                  filterable
                  placeholder="Source Type(s)"
                  style="width: 100%"
                  :choices="sourceTypeChoices"
                />
              </BBFormItem>
            </BBForm>
          </div>
        </div>
      </div>
    </div>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="$store.getters.featureFlags.newCustomAutomationSegment"
    />
    <BBForm v-else>
      <BBFormItem>
        <ApolloButton variant="primary" @click.stop="commitCondition"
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
  computed: {
    saveProps() {
      return {
        label: 'Save Condition',
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
    sourceTypeChoices() {
      return this.source_names.map((source) => ({
        label: source.name,
        value: source.name,
      }));
    },
  },
  data() {
    return {
      timeframe: 'all',
      time_comparison: null,
      dates: null,
      relative_days: null,
      source_types: null,
      type_filtering: false,
      source_names: [],
    };
  },
  created() {
    this.fetchSourceTypes();
    if (this.editedRule) {
      this.timeframe = this.editedRule.timeframe;
      this.time_comparison = this.editedRule.time_comparison;
      this.relative_days = this.editedRule.relative_days;

      this.type_filtering = this.editedRule.type_filtering;
      this.source_types = this.editedRule.source_types;

      if (this.editedRule.end_date) {
        this.dates = [this.editedRule.start_date, this.editedRule.end_date];
      } else {
        this.dates = this.editedRule.start_date;
      }
    }
  },
  methods: {
    fetchSourceTypes() {
      api
        .getContactSourceNames()
        .then((response) => {
          this.source_names = response.source_names;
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
        timeframe: this.timeframe,
        time_comparison: this.time_comparison,
        start_date: Array.isArray(this.dates) ? this.dates[0] : this.dates,
        end_date: Array.isArray(this.dates) ? this.dates[1] : null,
        relative_days: this.relative_days,
        source_types: this.source_types,
        type_filtering: this.type_filtering,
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
