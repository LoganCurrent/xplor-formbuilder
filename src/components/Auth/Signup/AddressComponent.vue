<template>
  <BbCard class="bb-card">
    <h1>Company Address</h1>
    <BBForm @submit.prevent>
      <BBFormItem>
        <label for="address_1">Address Line 1</label>
        <ApolloInput
          id="address_1"
          v-model="address.address_1"
          placeholder="Address Line 1"
          @input="($event) => validateField($event, 'address_1')"
          :error="fieldErrors.address_1"
        />
      </BBFormItem>
      <BBFormItem>
        <label for="address_2">Address Line 2</label>
        <ApolloInput
          id="address_2"
          v-model="address.address_2"
          placeholder="Address Line 2"
        />
      </BBFormItem>
      <BBFormItem>
        <label for="city">City</label>
        <ApolloInput
          id="city"
          v-model="address.city"
          placeholder="City"
          @input="($event) => validateField($event, 'city')"
          :error="fieldErrors.city"
        />
      </BBFormItem>
      <div class="bb-row">
        <div class="bb-col" style="width: 45.83%">
          <BBFormItem>
            <label for="state">State / Province</label>
            <ApolloInput
              id="state"
              v-model="address.state"
              placeholder="State"
              @input="($event) => validateField($event, 'state')"
              :error="fieldErrors.state"
            />
          </BBFormItem>
        </div>
        <div class="bb-col" style="width: 50%; margin-left: 4.17%">
          <BBFormItem>
            <label for="zip_code">Zip Code / Postal Code</label>
            <ApolloInput
              id="zip_code"
              v-model="address.zip_code"
              placeholder="Zip Code / Postal Code"
              @input="($event) => validateField($event, 'zip_code')"
              :error="fieldErrors.zip_code"
            />
          </BBFormItem>
        </div>
      </div>
      <BBFormItem>
        <label for="country">Country</label>
        <div>
          <ApolloSelect
            v-model="address.country"
            filterable
            placeholder="Country"
            style="width: 100%"
            :choices="countriesChoices"
            @change="($event) => validateField($event, 'country')"
            :error="fieldErrors.country"
          />
        </div>
      </BBFormItem>
      <BBFormItem style="text-align: center; margin-top: 1.5rem">
        <ApolloButton
          variant="primary"
          :loading="loading"
          :disabled="!allFieldsValid"
          @click.stop="updateAddress"
          >Continue</ApolloButton
        >
      </BBFormItem>
    </BBForm>
  </BbCard>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import countries from '../countries.json';

export default {
  data() {
    return {
      loading: false,
      countries,
      fieldErrors: {
        address_1: '',
        address_2: '',
        city: '',
        state: '',
        zip_code: '',
        country: '',
      },
      addressRules: {
        address_1: [
          {
            message: 'Your address is required',
            validator: (value) => value && value.length > 0,
          },
        ],
        city: [
          {
            message: 'Your city is required',
            validator: (value) => value && value.length > 0,
          },
        ],
        state: [
          {
            message: 'Your state is required',
            validator: (value) => value && value.length > 0,
          },
        ],
        zip_code: [
          {
            message: 'Your zip code or province is required',
            validator: (value) => value && value.length > 0,
          },
        ],
        country: [
          {
            message: 'Your country is required',
            validator: (value) => value && value.length > 0,
          },
        ],
      },
      address: {
        address_1: '',
        address_2: '',
        city: '',
        state: '',
        zip_code: '',
        country: '',
      },
    };
  },
  computed: {
    countriesChoices() {
      return countries.map((country) => ({
        label: country.label,
        value: country.value,
      }));
    },
    allFieldsValid() {
      for (const key in this.addressRules) {
        const rules = this.addressRules[key];
        const value = this.address[key];
        const hasError = rules.some((rule) => !rule.validator(value));
        if (hasError) {
          return false;
        }
      }
      return true;
    },
  },
  created() {
    // Seed from the URL-aware context account so the prefilled address matches
    // the account `updateAddress` writes to via `accountContextId` (a tab on a
    // divergent URL account would otherwise prefill and persist the session
    // account's address). Falls back to `current_account` when the flag is off.
    const account = this.$store.getters.contextAccount;
    for (const key in this.address) {
      if (account[key]) {
        this.address = { ...this.address, [key]: account[key] };
      }
    }
  },
  methods: {
    validateField(value, field) {
      const rules = this.addressRules[field];
      if (!rules) return; // No rules for this field (e.g., address_2)
      const failedRule = rules.find((rule) => !rule.validator(value));
      this.fieldErrors[field] = failedRule ? failedRule.message : '';
    },
    updateAddress() {
      const accountId = this.$store.getters.accountContextId;

      this.loading = true;
      api
        .updateAccount(accountId, this.address)
        .then(() => {
          this.loading = false;
          this.$store.dispatch('refreshUser').then(() => {
            EventBus.$emit('signup.address.done');
          });
        })
        .catch((err) => {
          this.loading = false;
          this.$message({
            type: 'error',
            message: err,
          });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card {
  max-width: 500px;
  width: 500px;
  min-width: 500px;
  border: none;
}

.bb-card h1 {
  font-size: 1.75rem;
  color: #00152a;
  margin-bottom: 2.5rem;
}
</style>
