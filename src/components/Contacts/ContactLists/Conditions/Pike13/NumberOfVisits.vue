<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">1</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        What visit statuses would you like to filter on?
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <ApolloSelect
            v-model="visit_statuses"
            filterable
            mode="multi"
            collapse-tags
            placeholder="Select Statuses"
            style="width: 100%"
            :choices="statusChoices"
          />
        </div>
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">2</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        How many visits have the contacts completed?
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1rem">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <ApolloChoicelist
              v-model="visit_comparison"
              name="visit_comparison"
              :choices="[
                { label: 'At least', value: 'more' },
                { label: 'Less than', value: 'less' },
                { label: 'Exactly', value: 'exactly' },
                { label: 'Between', value: 'between' },
              ]"
            />
            <div style="margin-top: 1rem" v-if="visit_comparison">
              <div v-if="visit_comparison && visit_comparison !== 'between'">
                <ApolloNumberInput
                  v-model="visit_number_start"
                  :min="0"
                  :showControls="true"
                />
              </div>
              <div v-if="visit_comparison && visit_comparison === 'between'">
                <ApolloNumberInput
                  v-model="visit_number_start"
                  :min="0"
                  :showControls="true"
                />
                and
                <ApolloNumberInput
                  v-model="visit_number_end"
                  :min="0"
                  :showControls="true"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">3</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        During what timeframe did the contacts complete their visits?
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
                { label: 'In the next', value: 'future' },
              ]"
            />
            <div class="block" style="display: flex; align-items: center">
              <ApolloNumberInput
                :min="0"
                v-model="relative_days"
                :showControls="true"
              />
              &nbsp; days<span
                v-if="
                  time_comparison &&
                  time_comparison !== 'within' &&
                  time_comparison !== 'future'
                "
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
        Do you want to filter on visits with specific Staff Members?
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1rem">
        <div class="bb-col" style="margin-left: 8.33%">
          <ApolloChoicelist
            v-model="filter_staff"
            name="filter_staff"
            :choices="[
              { label: 'Yes', value: true },
              { label: 'No', value: false },
            ]"
            @input="
              (val) => {
                if (!val) selected_staff = [];
              }
            "
          />
        </div>
      </div>

      <div class="bb-row" v-if="filter_staff">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <BBForm>
              <label>Staff Members</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="selected_staff"
                  filterable
                  style="width: 100%"
                  mode="multi"
                  placeholder="Staff Members"
                  :choices="staffChoices"
                />
              </BBFormItem>
            </BBForm>
          </div>
        </div>
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">5</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        Do you want to filter on visits with specific Payments Options?
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1rem">
        <div class="bb-col" style="margin-left: 8.33%">
          <ApolloChoicelist
            v-model="filter_payment_options"
            name="filter_payment_options"
            :choices="[
              { label: 'Yes', value: true },
              { label: 'No', value: false },
            ]"
            @input="
              (val) => {
                if (!val) {
                  selected_payments = [];
                  invert_payment = false;
                }
              }
            "
          />
        </div>
      </div>

      <div class="bb-row" v-if="filter_payment_options">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <BBForm>
              <label>Payment Options</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="selected_payments"
                  mode="multi"
                  filterable
                  style="width: 100%"
                  placeholder="Payment Options"
                  :choices="paymentOptionsChoices"
                />
                <ApolloToggle
                  v-model="invert_payment"
                  active-text="Filter on everything but the selected Payment Options"
                />
              </BBFormItem>
            </BBForm>
          </div>
        </div>
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">6</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        Do you want to filter on visits with specific Service Names?
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1rem">
        <div class="bb-col" style="margin-left: 8.33%">
          <ApolloChoicelist
            v-model="filter_service_names"
            name="filter_service_names"
            :choices="[
              { label: 'Yes', value: true },
              { label: 'No', value: false },
            ]"
            @input="
              (val) => {
                if (!val) {
                  selected_service_names = [];
                  invert_services = false;
                }
              }
            "
          />
        </div>
      </div>

      <div class="bb-row" v-if="filter_service_names">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <BBForm>
              <label>Service Names</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="selected_service_names"
                  mode="multi"
                  filterable
                  style="width: 100%"
                  placeholder="Service Names"
                  :choices="serviceNamesChoices"
                />
                <ApolloToggle
                  v-model="invert_services"
                  active-text="Filter on everything but the selected Services Names"
                />
              </BBFormItem>
            </BBForm>
          </div>
        </div>
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">7</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        Do you want to filter on visits with specific Events?
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1rem">
        <div class="bb-col" style="margin-left: 8.33%">
          <ApolloChoicelist
            v-model="filter_events"
            name="filter_events"
            :choices="[
              { label: 'Yes', value: true },
              { label: 'No', value: false },
            ]"
            @input="
              (val) => {
                if (!val) {
                  selected_events = [];
                  invert_events = false;
                }
              }
            "
          />
        </div>
      </div>

      <div class="bb-row" v-if="filter_events">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <BBForm>
              <label>Events</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="selected_events"
                  mode="multi"
                  filterable
                  style="width: 100%"
                  placeholder="Events"
                  :choices="eventChoices"
                />
                <ApolloToggle
                  v-model="invert_events"
                  active-text="Filter on everything but the selected Events"
                />
              </BBFormItem>
            </BBForm>
          </div>
        </div>
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">8</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        Do you want to filter on visits at specific Locations?
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1rem">
        <div class="bb-col" style="margin-left: 8.33%">
          <ApolloChoicelist
            v-model="filter_locations"
            name="filter_locations"
            :choices="[
              { label: 'Yes', value: true },
              { label: 'No', value: false },
            ]"
            @input="
              (val) => {
                if (!val) selected_locations = [];
              }
            "
          />
        </div>
      </div>

      <div class="bb-row" v-if="filter_locations">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <BBForm>
              <label>Locations</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="selected_locations"
                  mode="multi"
                  filterable
                  style="width: 100%"
                  placeholder="Locations"
                  :choices="locationChoices"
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
    <form @submit.prevent v-else>
      <div class="form-group">
        <button
          type="button"
          class="xpl-button xpl-button--primary"
          @click.stop="commitCondition"
        >
          Save this condition
        </button>
      </div>
    </form>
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
    statusChoices() {
      return this.statuses.map((status) => ({
        label: status.label,
        value: status.value,
      }));
    },
    staffChoices() {
      return this.staffes.map((staff) => ({
        label: staff.name,
        value: staff.name,
      }));
    },
    paymentOptionsChoices() {
      return this.payment_options.map((payment) => ({
        label: payment.name,
        value: payment.name,
      }));
    },
    serviceNamesChoices() {
      return this.service_names.map((service) => ({
        label: service.name,
        value: service.name,
      }));
    },
    eventChoices() {
      return this.events.map((event) => ({
        label: event.name,
        value: event.id,
      }));
    },
    locationChoices() {
      return this.locations.map((location) => ({
        label: location.name,
        value: location.id,
      }));
    },
  },
  data() {
    return {
      visit_statuses: ['completed'],
      statuses: [
        {
          label: 'Completed',
          value: 'completed',
        },
        {
          label: 'Expired',
          value: 'expired',
        },
        {
          label: 'Late Canceled',
          value: 'late_canceled',
        },
        {
          label: 'No Showed',
          value: 'noshowed',
        },
        {
          label: 'Registered',
          value: 'registered',
        },
        {
          label: 'Removed',
          value: 'removed',
        },
        {
          label: 'Reserved',
          value: 'reserved',
        },
        {
          label: 'Waiting',
          value: 'waiting',
        },
      ],
      timeframe: null,
      visit_number_start: null,
      visit_number_end: null,
      visit_comparison: 'more',
      time_comparison: 'more',
      relative_days: null,
      dates: null,
      filter_staff: false,
      filter_payment_options: false,
      filter_service_names: false,
      filter_events: false,
      filter_locations: false,
      staffes: [],
      selected_staff: [],
      payment_options: [],
      selected_payments: [],
      service_names: [],
      selected_service_names: [],
      events: [],
      selected_events: [],
      locations: [],
      selected_locations: [],
      invert_payment: false,
      invert_services: false,
      invert_events: false,
    };
  },
  created() {
    this.fetchStaffMembers();
    this.fetchPaymentOptions();
    this.fetchServiceNames();
    this.fetchEvents();
    this.fetchLocations();

    if (this.editedRule) {
      this.timeframe = this.editedRule.timeframe;
      this.visit_number_start = this.editedRule.visit_number_start;
      this.visit_number_end = this.editedRule.visit_number_end;
      this.visit_comparison = this.editedRule.visit_comparison;
      this.time_comparison = this.editedRule.time_comparison;
      this.relative_days = this.editedRule.relative_days;

      if (this.editedRule.end_date) {
        this.dates = [this.editedRule.start_date, this.editedRule.end_date];
      } else {
        this.dates = this.editedRule.start_date;
      }

      if (this.editedRule.staffes.length) {
        this.filter_staff = true;
      }

      if (this.editedRule.payment_options.length) {
        this.filter_payment_options = true;
      }

      if (this.editedRule.service_names.length) {
        this.filter_service_names = true;
      }

      if (this.editedRule.events.length) {
        this.filter_events = true;
      }

      if (this.editedRule.locations.length) {
        this.filter_locations = true;
      }

      this.selected_staff = this.editedRule.staffes;
      this.selected_payments = this.editedRule.payment_options;
      this.selected_service_names = this.editedRule.service_names;
      this.selected_events = this.editedRule.events;
      this.selected_locations = this.editedRule.locations;
      this.visit_statuses = this.editedRule.visit_statuses;

      this.invert_payment = this.editedRule.invert_payment;
      this.invert_services = this.editedRule.invert_services;
      this.invert_events = this.editedRule.invert_events;
    }
  },
  methods: {
    fetchStaffMembers() {
      api
        .getStaffMembers()
        .then((response) => {
          this.staffes = response.staffes;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchPaymentOptions() {
      api
        .getPaymentOptions()
        .then((response) => {
          this.payment_options = response.payment_options;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchServiceNames() {
      api
        .getServiceNames()
        .then((response) => {
          this.service_names = response.service_names;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchEvents() {
      api
        .getPikeEvents()
        .then((response) => {
          this.events = response.events;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchLocations() {
      api
        .getPikeServiceLocations()
        .then((response) => {
          this.locations = response.locations;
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
        visit_statuses: this.visit_statuses,
        timeframe: this.timeframe,
        visit_number_start: this.visit_number_start,
        visit_number_end: this.visit_number_end,
        visit_comparison: this.visit_comparison,
        time_comparison: this.time_comparison,
        start_date: Array.isArray(this.dates) ? this.dates[0] : this.dates,
        end_date: Array.isArray(this.dates) ? this.dates[1] : null,
        relative_days: this.relative_days,
        staffes: this.selected_staff,
        payment_options: this.selected_payments,
        service_names: this.selected_service_names,
        events: this.selected_events,
        locations: this.selected_locations,
        invert_payment: this.invert_payment,
        invert_services: this.invert_services,
        invert_events: this.invert_events,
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
