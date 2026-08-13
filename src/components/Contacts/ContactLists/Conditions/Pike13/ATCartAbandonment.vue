<template>
  <div class="sidebar-inner" style="width: 100%">
    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1.25rem">
        <div class="bb-col" style="width: 8.33%">
          <span class="step-circle">1</span>
        </div>
        <div style="width: 91.67%" class="v2__heading bb-col">
          When did the contacts {{ abandoned ? '' : 'not ' }}abandon their cart?
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 1.5rem">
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
              v-model="comparison"
              name="comparison"
              :choices="[
                { label: 'Before', value: 'before' },
                { label: 'Between', value: 'between' },
                { label: 'After', value: 'after' },
              ]"
            />

            <div class="block before" v-if="comparison === 'before'">
              <ApolloInputDate
                v-if="comparison === 'before'"
                v-model="dateBefore"
                placeholder="Pick a date"
                popper-class="before"
                :picker-options="beforePickerOptions"
              />
            </div>

            <div class="block" v-if="comparison === 'after'">
              <ApolloInputDate
                v-model="dateAfter"
                :picker-options="afterPickerOptions"
                placeholder="Pick a date"
                popper-class="after"
                :max="new Date()"
              />
            </div>

            <div class="block" v-if="comparison && comparison === 'between'">
              <ApolloInputDate v-model="datesBetween" mode="range" />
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
    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="$store.getters.featureFlags.newCustomAutomationSegment"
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
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['condition', 'editedRule', 'enrollment', 'cancelProps'],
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
  },
  data() {
    return {
      abandoned: true,
      timeframe: 'all',
      comparison: null,
      relative_days: null,
      datesBetween: null,
      dateBefore: null,
      dateAfter: null,
      payloadTimeframeValue: null,
      afterPickerOptions: {
        disabledDate(date) {
          return date > new Date();
        },
      },
      beforePickerOptions: {
        disabledDate() {
          return false;
        },
      },
    };
  },
  created() {
    if (this.editedRule) {
      this.abandoned = this.editedRule.abandoned;
      this.timeframe = this.editedRule.timeframe;
      if (this.editedRule.comparison === 'between') {
        this.datesBetween = [
          this.editedRule.start_date,
          this.editedRule.end_date,
        ];
      } else if (this.editedRule.comparison === 'after') {
        this.dateAfter = this.editedRule.start_date;
      } else {
        this.dateBefore = this.editedRule.start_date;
      }
      this.comparison = this.editedRule.comparison;
      this.relative_days = this.editedRule.relative_days;
      this.selected_landing_pages = this.editedRule.landing_pages;
    }
  },
  methods: {
    commitCondition() {
      // This cleans up the payload so it doesn't send back key's to the backend we dont need use
      if (this.timeframe === 'relative') {
        this.datesBetween = null;
        this.dateBefore = null;
        this.dateAfter = null;
        this.comparison = null;
      } else if (this.timeframe === 'absolute') {
        this.relative_days = null;
      } else if (this.timeframe === 'all') {
        this.datesBetween = null;
        this.dateBefore = null;
        this.dateAfter = null;
        this.relative_days = null;
        this.comparison = null;
        this.payloadTimeframeValue = null;
      }
      if (this.comparison === 'between') {
        this.payloadTimeframeValue = this.datesBetween;
      } else if (this.comparison === 'after') {
        this.payloadTimeframeValue = this.dateAfter;
      } else {
        this.payloadTimeframeValue = this.dateBefore;
      }
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        abandoned: this.abandoned,
        timeframe: this.timeframe,
        comparison: this.comparison,
        relative_days: this.relative_days,
        start_date: Array.isArray(this.payloadTimeframeValue)
          ? this.payloadTimeframeValue[0]
          : this.payloadTimeframeValue,
        end_date: Array.isArray(this.payloadTimeframeValue)
          ? this.payloadTimeframeValue[1]
          : null,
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
