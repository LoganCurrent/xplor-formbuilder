<template>
  <div class="sidebar-inner" style="width: 100%">
    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1.25rem">
        <div class="bb-col" style="width: 8.33%">
          <span class="step-circle">1</span>
        </div>
        <div style="width: 91.67%" class="v2__heading bb-col">
          Do you want contacts who have or do not have a reservation in the
          future?
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 2rem">
        <div class="bb-col" style="margin-left: 8.33%">
          <ApolloChoicelist
            v-model="has_reservation"
            name="has_reservation"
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
          How far in the future?
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 2rem">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <BBForm>
              <BBFormItem>
                <ApolloSelect
                  v-model="timeframe"
                  placeholder="Choose a timeframe"
                  :choices="timeframeChoices"
                  style="min-width: 190px"
                />
                <ApolloNumberInput
                  v-model="relative_days"
                  :min="0"
                  :showControls="true"
                />
                days <span v-if="timeframe === 'exactly'">from now</span>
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
          How many reservations?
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
                  if (!val) selected_payments = [];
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
          Do you want to filter on visits with specific Event Names?
        </div>
      </div>

      <div style="margin-bottom: 2rem">
        <div class="bb-row" style="margin-bottom: 1rem">
          <div class="bb-col" style="margin-left: 8.33%">
            <ApolloChoicelist
              v-model="filter_event_names"
              name="filter_event_names"
              :choices="[
                { label: 'Yes', value: true },
                { label: 'No', value: false },
              ]"
              @input="
                (val) => {
                  if (!val) selected_events = [];
                }
              "
            />
          </div>
        </div>

        <div class="bb-row" v-if="filter_event_names">
          <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
            <div class="options">
              <BBForm>
                <label>Event Names</label>
                <BBFormItem>
                  <ApolloSelect
                    v-model="selected_events"
                    mode="multi"
                    filterable
                    style="width: 100%"
                    placeholder="Event Names"
                    :choices="eventChoices"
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
                  if (!val) selected_service_names = [];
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
                </BBFormItem>
              </BBForm>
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
  props: ['condition', 'editedRule', 'cancelProps'],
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
    timeframeChoices() {
      return [
        { label: 'Within the next', value: 'more' },
        { label: 'Exactly', value: 'exactly' },
      ];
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
    eventChoices() {
      return this.events.map((event) => ({
        label: event.name,
        value: event.id,
      }));
    },
    serviceNamesChoices() {
      return this.service_names.map((service) => ({
        label: service.name,
        value: service.name,
      }));
    },
  },
  data() {
    return {
      has_reservation: true,
      timeframe: 'more',
      relative_days: 1,
      filter_staff: false,
      filter_payment_options: false,
      filter_service_names: false,
      filter_event_names: false,
      staffes: [],
      selected_staff: [],
      payment_options: [],
      selected_payments: [],
      service_names: [],
      selected_service_names: [],
      events: [],
      selected_events: [],
      visit_comparison: null,
      visit_number_start: 1,
      visit_number_end: 2,
    };
  },
  created() {
    this.fetchStaffMembers();
    this.fetchPaymentOptions();
    this.fetchServiceNames();
    this.fetchEvents();

    if (this.editedRule) {
      this.has_reservation = this.editedRule.has_reservation;
      this.timeframe = this.editedRule.timeframe;
      this.relative_days = this.editedRule.relative_days;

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
        this.filter_event_names = true;
      }

      this.selected_staff = this.editedRule.staffes;
      this.selected_payments = this.editedRule.payment_options;
      this.selected_service_names = this.editedRule.service_names;
      this.selected_events = this.editedRule.events;

      this.visit_comparison = this.editedRule.visit_comparison;
      this.visit_number_start = this.editedRule.visit_number_start;
      this.visit_number_end = this.editedRule.visit_number_end;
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
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        has_reservation: this.has_reservation,
        timeframe: this.timeframe,
        relative_days: this.relative_days,
        staffes: this.selected_staff,
        payment_options: this.selected_payments,
        service_names: this.selected_service_names,
        events: this.selected_events,
        visit_comparison: this.visit_comparison,
        visit_number_start: this.visit_number_start,
        visit_number_end: this.visit_number_end,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.options {
  padding: 1.25rem;
  padding-bottom: 0.5rem;
  background-color: #f5f8fb;
  margin-bottom: 1.5rem;
}
</style>
