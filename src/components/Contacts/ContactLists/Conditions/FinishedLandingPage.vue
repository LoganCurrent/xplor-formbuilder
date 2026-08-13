<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">1</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        Do you want to find the contacts who have finished or have not finished
        Landing Page?
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 2rem">
      <div class="bb-col" style="margin-left: 8.33%">
        <ApolloChoicelist
          v-model="finished"
          name="finished"
          :choices="[
            { label: 'Contacts who have', value: true },
            { label: 'Contacts who have not', value: false },
          ]"
        />
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">2</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        What Landing Page(s) did the contacts
        {{ finished ? '' : 'not ' }}finish?
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1.5rem">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <ApolloChoicelist
            v-model="specific"
            name="specific"
            :choices="[
              { label: 'Any', value: false },
              { label: 'Specific one(s)', value: true },
            ]"
          />
        </div>
      </div>

      <div class="bb-row" v-if="specific">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <label>Landing Page(s)</label>
            <ApolloSelect
              v-model="selected_landing_pages"
              mode="multi"
              collapse-tags
              filterable
              placeholder="Landing Page(s)"
              style="width: 100%"
              value-key="id"
              :choices="landingPageChoices"
            />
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
          When did the contacts {{ finished ? '' : 'not ' }}finish these pages?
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

            <div class="block" v-if="comparison && comparison !== 'between'">
              <ApolloInputDate v-model="dates" placeholder="Pick a date" />
            </div>

            <div class="block" v-if="comparison && comparison === 'between'">
              <ApolloInputDate
                v-model="dates"
                mode="range"
                start-placeholder="Start"
                end-placeholder="End"
              />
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
                min="0"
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
  components: { SidebarFooter },
  data() {
    return {
      finished: true,
      specific: false,
      selected_landing_pages: [],
      landing_pages: [],
      timeframe: 'all',
      comparison: null,
      relative_days: 1,
      dates: null,
    };
  },
  computed: {
    landingPageChoices() {
      return this.landing_pages.map((page) => ({
        label: page.name,
        value: page,
      }));
    },
    showSaveButton() {
      if (
        !this.$store.getters.featureFlags.newCustomAutomationButtonVisibility
      ) {
        return true;
      }

      const hasSpecificWithoutSelection =
        this.specific && !this.selected_landing_pages.length;
      const hasAbsoluteTimeframeWithoutRequiredData =
        this.timeframe === 'absolute' && (!this.comparison || !this.dates);
      const hasRelativeTimeframeWithoutComparison =
        this.timeframe === 'relative' && !this.comparison;

      return !(
        hasSpecificWithoutSelection ||
        hasAbsoluteTimeframeWithoutRequiredData ||
        hasRelativeTimeframeWithoutComparison
      );
    },
    saveProps() {
      return {
        label: 'Save Condition',
        isVisible: true,
        disabled: !this.showSaveButton,
        onClick: this.commitCondition,
      };
    },
  },

  created() {
    this.fetchLandingPages();

    if (this.editedRule) {
      this.finished = this.editedRule.finished;
      this.specific = this.editedRule.specific;
      this.timeframe = this.editedRule.timeframe;
      this.comparison = this.editedRule.comparison;
      this.relative_days = this.editedRule.relative_days;
      this.selected_landing_pages = this.editedRule.landing_pages;

      if (this.editedRule.end_date) {
        this.dates = [this.editedRule.start_date, this.editedRule.end_date];
      } else {
        this.dates = this.editedRule.start_date;
      }
    }
  },
  watch: {
    specific(newVal) {
      if (newVal === false) {
        this.selected_landing_pages = [];
      }
    },
    timeframe(_, oldValue) {
      if (
        this.$store.getters.featureFlags.newCustomAutomationSegment &&
        oldValue !== 'all'
      ) {
        this.comparison = null;
      }
    },
  },
  methods: {
    fetchLandingPages() {
      api
        .checkoutFlows()
        .then((response) => {
          this.landing_pages = response.checkoutflows;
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
        finished: this.finished,
        specific: this.specific,
        timeframe: this.timeframe,
        comparison: this.comparison,
        relative_days: this.relative_days,
        start_date: Array.isArray(this.dates) ? this.dates[0] : this.dates,
        end_date: Array.isArray(this.dates) ? this.dates[1] : null,
        landing_pages: this.selected_landing_pages,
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
