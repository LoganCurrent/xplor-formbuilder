<template>
  <BBForm @submit.prevent>
    <div
      class="field"
      v-if="
        ![
          'birthday',
          'referral_source',
          'home_location',
          'waiver_signed',
          'mt_opt_in_email',
          'mt_opt_in_sms',
          'password',
          'mt_terms_and_service',
        ].includes(fieldName)
      "
    >
      <label data-test-placeholder v-if="!shadow">{{ placeholder }}</label>
      <ApolloInput
        data-test-input
        v-model="field"
        :placeholder="placeholder"
        :style="{ opacity: required || include ? 1 : 0.3 }"
        readonly
      />
      <div>
        <ApolloCheckbox
          data-test-required-switch
          size="mini"
          v-model="req"
          label="Required"
          @change="changeRequired"
          :disabled="disabled"
        />
      </div>
    </div>
    <div class="field" v-if="fieldName === 'password' && !vendorSyncSettings">
      <label data-test-placeholder v-if="!shadow">{{ placeholder }}</label>
      <ApolloInput
        data-test-input
        v-model="field"
        :placeholder="placeholder"
        readonly
      />
      <div>
        <ApolloCheckbox
          data-test-required-switch
          size="mini"
          v-model="req"
          label="Required"
          @change="changeRequired"
          :disabled="disabled"
        />
      </div>
    </div>
    <div class="field" v-if="fieldName === 'referral_source'">
      <label data-test-referral-placeholder v-if="!shadow">{{
        placeholder
      }}</label>
      <div>
        <ApolloSelect
          :style="{ opacity: required || include ? 1 : 0.3 }"
          data-test-referral-select
          v-model="field"
          placeholder="Referral Source"
          readonly
          style="width: 100%"
          :choices="referralTypeChoices"
        />
      </div>
      <div>
        <ApolloCheckbox
          data-test-referral-required-switch
          size="mini"
          v-model="req"
          label="Required"
          @change="changeRequired"
          :disabled="disabled"
        />
      </div>
    </div>
    <div class="field" v-if="fieldName === 'birthday'">
      <label data-test-birthday-placeholder>{{ placeholder }}</label>
      <div class="bb-row" :style="{ opacity: required || include ? 1 : 0.3 }">
        <div class="bb-col" style="width: 28.17%">
          <ApolloSelect
            data-test-day-select
            v-model="day"
            placeholder="Day"
            :choices="dayChoices"
            style="width: 100%"
          />
        </div>
        <div class="bb-col" style="width: 28.17%; margin-left: 4.17%">
          <ApolloSelect
            data-test-month-select
            v-model="month"
            placeholder="Month"
            :choices="monthChoices"
            style="width: 100%"
          />
        </div>
        <div class="bb-col" style="width: 28.17%; margin-left: 4.17%">
          <ApolloSelect
            data-test-year-select
            v-model="year"
            placeholder="Year"
            :choices="yearChoices"
            style="width: 100%"
          />
        </div>
      </div>
      <div>
        <ApolloCheckbox
          data-test-birthday-required-switch
          size="mini"
          v-model="req"
          label="Required"
          @change="changeRequired"
          :disabled="disabled"
        />
      </div>
    </div>
    <div class="field" v-if="fieldName === 'waiver_signed'">
      <ApolloTooltip
        data-test-field-tooltip-waiver
        class="item"
        effect="light"
        content="This a required field for MarianaTek account creation."
        placement="right"
        popper-class="mt-auto-account-creation-tooltip 3"
      >
        <label data-test-field-placeholder-waiver v-if="!shadow">{{
          placeholder
        }}</label>
      </ApolloTooltip>
      <ApolloCheckbox
        :style="{ opacity: include ? 1 : 0.3 }"
        id="waiver-checkbox"
        style="display: block; margin-bottom: 0"
        data-test-waiver-check
        v-model="field"
        label="Yes"
      />
    </div>

    <div
      class="field"
      v-if="fieldName === 'mt_opt_in_sms' || fieldName === 'mt_opt_in_email'"
    >
      <ApolloTooltip
        data-test-field-tooltip-opt-in
        class="item"
        effect="light"
        content="This a required field for MarianaTek account creation."
        placement="right"
        popper-class="mt-auto-account-creation-tooltip 4"
      >
        <label class="label-overide" data-test-field-placeholder-opt-in>{{
          placeholder
        }}</label>
      </ApolloTooltip>
      <div class="opt-in-field-content">
        <ApolloCheckbox
          v-if="fieldName === 'mt_opt_in_email'"
          class="vendor-sync-checkbox"
          style="display: inline"
          data-test-opt-in-email
          v-model="field"
        ></ApolloCheckbox>
        <ApolloCheckbox
          v-if="fieldName === 'mt_opt_in_sms'"
          class="vendor-sync-checkbox"
          style="display: inline"
          data-test-opt-in-sms
          v-model="field"
        ></ApolloCheckbox>
        <span>
          {{ optInCommunicationsLabel }}
        </span>
      </div>
    </div>

    <div class="field" v-if="fieldName === 'mt_terms_and_service'">
      <ApolloTooltip
        data-test-field-tooltip
        class="item"
        effect="light"
        content="This a required field for MarianaTek account creation."
        placement="right"
        popper-class="mt-auto-account-creation-tooltip 5"
      >
        <label
          class="label-overide"
          data-test-field-placeholder-terms-and-conditions
          v-if="!shadow"
          >{{ placeholder }}</label
        >
      </ApolloTooltip>
      <div class="opt-in-field-content">
        <ApolloCheckbox
          class="vendor-sync-checkbox"
          style="display: inline; margin-bottom: 0"
          data-test-terms-and-conditions
          v-model="field"
          label=""
        ></ApolloCheckbox>
        <span data-test-terms-and-conditions-text>
          I agree to electronically signing the
          <a :href="termsAndServiceUrlsMT.terms_of_service_url"
            >Terms of Service</a
          >
          and
          <a :href="termsAndServiceUrlsMT.privacy_policy_url">Privacy Policy</a
          >.
        </span>
      </div>
    </div>
    <div>
      <ApolloToggle
        v-if="!vendorSyncSettings"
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
import * as api from '@/api';
import EventBus from '@/event-bus';
import axios from 'axios';
import { enviromentVariables } from '@/values/enviromentValues';

export default {
  props: [
    'placeholder',
    'disabled',
    'include',
    'fieldName',
    'shadow',
    'fieldIndex',
    'required',
    'vendorSyncSettings',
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
      termsAndServiceUrlsMT: {
        terms_of_service_url: '',
        privacy_policy_url: '',
      },
    };
  },
  created() {
    if (this.fieldName === 'referral_source') {
      this.fetchReferralTypes();
    }
    if (this.fieldName === 'mt_terms_and_service') {
      this.fetchTermsandServiceUrlsMT();
    }
  },
  methods: {
    emitValue(value) {
      EventBus.$emit('forms.update.field', this.fieldIndex, value);
    },
    changeRequired(value) {
      EventBus.$emit('forms.update.required', this.fieldIndex, value);
    },
    async fetchReferralTypes() {
      try {
        const response = await api.getMindbodyReferralTypes();
        this.referral_types = response.types;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async fetchTermsandServiceUrlsMT() {
      const enviroment =
        enviromentVariables.apiUrl === 'staging' ? 'staging-api' : 'api';
      try {
        const accountId = this.$store.getters.accountContextId;
        const response = await axios.get(
          `https://${enviroment}.brandbot.cloud/vendor/marianatek/accounts/${accountId}/terms_and_service`
        ); //eslint-disable-line
        this.termsAndServiceUrlsMT = response.data;
      } catch (err) {
        this.$message({
          type: 'error',
          message: err,
          caption: 'No Terms of Service and Privacy Policy found',
        });
      }
    },
  },
  computed: {
    optInCommunicationsLabel() {
      return `By selecting this option, you agree to receive marketing communications via ${this.fieldName === 'mt_opt_in_sms' ? 'sms' : 'email'}.`;
    },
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
};
</script>
<style lang="scss" scoped>
@import 'src/scss/global/_variables.scss';
.bb-form {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.field {
  width: 70%;
  display: grid;
}
#waiver-checkbox {
  margin-bottom: 0;
  display: block;
}
.vendor-sync-checkbox {
  color: #303133;
  //font-family: 'Muli', sans-serif;
  font-size: 14px;
  font-weight: 700;
}
.opt-in-field-content {
  display: inline-flex;
  color: #8b9bac;
  font-size: 0.75rem;
}
.label-overide {
  padding-left: 0;
}
</style>
