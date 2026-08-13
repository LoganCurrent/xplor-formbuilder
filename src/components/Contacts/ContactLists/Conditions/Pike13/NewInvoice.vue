<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">1</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        Do you want to find contacts who have or do not have an invoice with the
        following filters?
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 2rem">
      <div class="bb-col" style="margin-left: 8.33%">
        <ApolloChoicelist
          v-model="has_invoice"
          name="has_invoice"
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
        What invoice status would you like to filter on?
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <BBForm>
            <BBFormItem>
              <ApolloSelect
                v-model="selected_statuses"
                filterable
                mode="multi"
                placeholder="Statuses"
                style="width: 100%"
                :choices="statusChoices"
              />
            </BBFormItem>
          </BBForm>
        </div>
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">3</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        What is the invoice due date?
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
              ...(goalList
                ? [
                    {
                      label: 'Since entering campaign',
                      value: 'entering_campaign',
                    },
                  ]
                : []),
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
        <span class="step-circle">4</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        Filter on invoices with discounts?
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 2rem">
      <div class="bb-col" style="margin-left: 8.33%">
        <ApolloChoicelist
          v-model="has_discounts"
          name="has_discounts"
          :choices="[
            { label: 'Yes', value: true },
            { label: 'No', value: false },
          ]"
        />
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">5</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        Filter on invoices with adjustments?
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 2rem">
      <div class="bb-col" style="margin-left: 8.33%">
        <ApolloChoicelist
          v-model="has_adjustments"
          name="has_adjustments"
          :choices="[
            { label: 'Yes', value: true },
            { label: 'No', value: false },
          ]"
        />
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
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['condition', 'editedRule', 'goalList', 'cancelProps'],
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
    statusChoices() {
      return this.statuses.map((status) => ({
        label: status.label,
        value: status.value,
      }));
    },
  },
  data() {
    return {
      selected_statuses: [],
      statuses: [
        {
          label: 'Closed',
          value: 'closed',
        },
        {
          label: 'Open',
          value: 'open',
        },
        {
          label: 'Canceled',
          value: 'canceled',
        },
        {
          label: 'On Hold',
          value: 'on_hold',
        },
        {
          label: 'Purchase Request',
          value: 'purchase_request',
        },
      ],
      timeframe: 'all',
      time_comparison: null,
      dates: null,
      relative_days: null,
      has_discounts: false,
      has_adjustments: false,
      has_invoice: false,
    };
  },
  created() {
    if (this.editedRule) {
      this.timeframe = this.editedRule.timeframe;
      this.time_comparison = this.editedRule.time_comparison;
      this.relative_days = this.editedRule.relative_days;

      if (this.editedRule.end_date) {
        this.dates = [this.editedRule.start_date, this.editedRule.end_date];
      } else {
        this.dates = this.editedRule.start_date;
      }

      this.selected_statuses = this.editedRule.statuses;
      this.has_adjustments = this.editedRule.has_adjustments;
      this.has_discounts = this.editedRule.has_discounts;
      this.has_invoice = this.editedRule.has_invoice;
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
        timeframe: this.timeframe,
        time_comparison: this.time_comparison,
        start_date: Array.isArray(this.dates) ? this.dates[0] : this.dates,
        end_date: Array.isArray(this.dates) ? this.dates[1] : null,
        relative_days: this.relative_days,
        statuses: this.selected_statuses,
        has_discounts: this.has_discounts,
        has_adjustments: this.has_adjustments,
        has_invoice: this.has_invoice,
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
