<template>
  <BBForm @submit.prevent>
    <div
      class="field"
      v-if="['birthday', 'referral_source'].indexOf(fieldName) === -1"
    >
      <label
        v-if="!shadow && !$store.getters.featureFlags.requiredFieldsInWaivers"
        >{{ placeholder }}</label
      >
      <ApolloInput v-model="field" :placeholder="placeholder" readonly />
      <div class="required-checkbox">
        <ApolloCheckbox
          data-test-required-checkbox
          size="mini"
          v-model="req"
          label="Mark as Required"
          @change="changeRequired"
          :disabled="disabled"
        />
      </div>
    </div>
    <div class="field" v-if="fieldName === 'referral_source'">
      <label v-if="!shadow">{{ placeholder }}</label>
      <div>
        <ApolloSelect
          v-model="field"
          placeholder="Referral Source"
          readonly
          style="width: 100%"
          :choices="referralTypeChoices"
        />
      </div>
      <div class="required-checkbox">
        <ApolloCheckbox
          data-test-required-checkbox
          size="mini"
          v-model="req"
          label="Mark as Required"
          @change="changeRequired"
          :disabled="disabled"
        />
      </div>
    </div>
    <div class="field" v-if="fieldName === 'birthday'">
      <label>{{ placeholder }}</label>
      <div class="bb-row">
        <div class="bb-col" style="width: 28.17%">
          <ApolloSelect
            v-model="day"
            placeholder="Day"
            :choices="dayChoices"
            style="width: 100%"
          />
        </div>
        <div class="bb-col" style="width: 28.17%; margin-left: 4.17%">
          <ApolloSelect
            v-model="month"
            placeholder="Month"
            :choices="monthChoices"
            style="width: 100%"
          />
        </div>
        <div class="bb-col" style="width: 28.17%; margin-left: 4.17%">
          <ApolloSelect
            v-model="year"
            placeholder="Year"
            :choices="yearChoices"
            style="width: 100%"
          />
        </div>
      </div>
      <div class="required-checkbox">
        <ApolloCheckbox
          data-test-required-checkbox
          size="mini"
          v-model="req"
          label="Mark as Required"
          @change="changeRequired"
          :disabled="disabled"
        />
      </div>
    </div>
    <div>
      <ApolloToggle
        data-test-include-switch
        active-text="Include"
        v-model="model"
        :disabled="disabled"
        @input="emitValue"
      />
    </div>
  </BBForm>
</template>
<script>
import { getMindbodyReferralTypes } from '@/api';
import EventBus from '@/event-bus';

export default {
  props: [
    'placeholder',
    'disabled',
    'include',
    'fieldName',
    'shadow',
    'fieldIndex',
    'required',
  ],
  data() {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = 0; i < 100; i += 1) {
      years.push(currentYear - i);
    }
    return {
      field: null,
      referral_types: [],
      model: this.include,
      req: this.required,
      day: null,
      month: null,
      year: null,
      days: [
        '01',
        '02',
        '03',
        '04',
        '05',
        '06',
        '07',
        '08',
        '09',
        '10',
        '11',
        '12',
        '13',
        '14',
        '15',
        '16',
        '17',
        '18',
        '19',
        '20',
        '21',
        '22',
        '23',
        '24',
        '25',
        '26',
        '27',
        '28',
        '29',
        '30',
        '31',
      ],
      months: [
        'January',
        'February',
        'March',
        'April',
        'May',
        'June',
        'July',
        'August',
        'September',
        'October',
        'November',
        'December',
      ],
      years,
    };
  },
  created() {
    if (this.fieldName === 'referral_source') {
      this.fetchReferralTypes();
    }
  },
  watch: {
    include() {
      this.model = this.include;
    },
  },
  computed: {
    referralTypeChoices() {
      return this.referral_types.map((item) => ({
        label: item,
        value: item,
      }));
    },
    dayChoices() {
      return this.days.map((day) => ({
        label: day,
        value: day,
      }));
    },
    monthChoices() {
      return this.months.map((mo) => ({
        label: mo,
        value: mo,
      }));
    },
    yearChoices() {
      return this.years.map((y) => ({
        label: y.toString(),
        value: y,
      }));
    },
  },
  methods: {
    emitValue(value) {
      EventBus.$emit('forms.update.field', this.fieldIndex, value);
    },
    changeRequired(value) {
      EventBus.$emit('forms.update.required', this.fieldIndex, value);
    },
    fetchReferralTypes() {
      getMindbodyReferralTypes()
        .then((response) => {
          this.referral_types = response.types;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.field {
  width: 70%;
  display: grid;
}
.required-checkbox {
  padding-top: 10px;
}
</style>
