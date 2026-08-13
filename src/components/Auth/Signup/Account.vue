<template>
  <BbCard class="bb-card">
    <h1>Company Details</h1>
    <BBForm @submit.prevent>
      <BBFormItem>
        <label for="name">Company Name</label>
        <ApolloInput
          id="name"
          v-model="account.name"
          placeholder="Company Name"
          @change="($event) => validateField($event, 'name')"
          :error="fieldErrors.name"
        />
      </BBFormItem>
      <BBFormItem>
        <label for="website">Business URL</label>
        <ApolloInput
          id="website"
          v-model.trim="account.website"
          placeholder="Business URL"
          @change="($event) => validateField($event, 'website')"
          :error="fieldErrors.website"
        />
      </BBFormItem>
      <BBFormItem>
        <label for="type">Timezone</label>
        <div>
          <ApolloSelect
            v-model="account.timezone"
            filterable
            :choices="timezoneChoices"
            placeholder="Timezone"
            style="width: 100%"
            @change="($event) => validateField($event, 'timezone')"
          />
        </div>
      </BBFormItem>
      <BBFormItem>
        <label for="type">Company Type</label>
        <div>
          <ApolloSelect
            v-model="account.type"
            filterable
            :choices="typeChoices"
            placeholder="Company Type"
            style="width: 100%"
            @change="($event) => validateField($event, 'type')"
            :error="fieldErrors.type"
          />
        </div>
      </BBFormItem>
      <BBFormItem style="text-align: center; margin-top: 1.5rem">
        <ApolloButton
          variant="primary"
          :loading="loading"
          :disabled="!allFieldsValid"
          @click.stop="createAccount"
          >Continue</ApolloButton
        >
      </BBFormItem>
    </BBForm>
  </BbCard>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import timezones from '@/data/timezones.json';

export default {
  props: ['pikeToken'],
  data() {
    return {
      timezones,
      loading: false,
      fieldErrors: {
        name: '',
        website: '',
        type: '',
        timezone: '',
      },
      types: [
        'CrossFit',
        'Dance',
        'Fitness',
        'Health Club',
        'Massage',
        'Martial Arts',
        'Personal Training',
        'Physical Therapy',
        'Pilates',
        'Barre',
        'Salon',
        'Spa',
        'Sports Training',
        'Wellness/Health Center',
        'Yoga',
        'Other',
      ],
      account: {
        name: '',
        website: '',
        type: '',
        timezone: null,
      },
      accountRules: {
        name: [
          {
            message: 'A company name is required',
            validator: (value) => {
              return value && value.length > 0;
            },
          },
        ],
        website: [
          {
            message: 'We need a valid url for your website.',
            validator: (value) => {
              const urlRegex =
                /^(http:\/\/www\.|https:\/\/www\.|http:\/\/|https:\/\/)?[a-z0-9]+([-.]{1}[a-z0-9]+)*\.[a-z]{2,5}(:[0-9]{1,5})?(\/.*)?$/gm;
              return value && urlRegex.test(value);
            },
          },
        ],
        type: [
          {
            message: 'Please select a company type',
            validator: (value) => {
              return value && value.length > 0;
            },
          },
        ],
        timezone: [
          {
            message: 'Please pick a timezone',
            validator: (value) => {
              return !!value;
            },
          },
        ],
      },
    };
  },
  computed: {
    timezoneChoices() {
      return this.timezones?.map((group) => ({
        groupName: group.group,
        options: group.zones.map((zone) => ({
          label: zone.name,
          value: zone.value,
        })),
      }));
    },
    typeChoices() {
      return this.types.map((type) => ({
        label: type,
        value: type,
      }));
    },
    allFieldsValid() {
      for (const key in this.accountRules) {
        const rules = this.accountRules[key];
        const value = this.account[key];
        const hasError = rules.some((rule) => !rule.validator(value));
        if (hasError) {
          return false;
        }
      }
      return true;
    },
  },
  created() {
    // Seed from the URL-aware context account so the prefilled fields match the
    // account `createAccount` writes to via `accountContextId`; otherwise a tab
    // on a divergent URL account would prefill the session account's details and
    // persist them onto the URL account. Falls back to `current_account` when
    // the flag is off or the accounts match.
    const account = this.$store.getters.contextAccount;
    if (account) {
      for (const key in this.account) {
        if (account[key]) {
          this.account = { ...this.account, [key]: account[key] };
        }
      }
    }
  },
  methods: {
    validateField(value, field) {
      const rules = this.accountRules[field];
      const failedRule = rules.find((rule) => !rule.validator(value));
      this.fieldErrors[field] = failedRule ? failedRule.message : '';
    },
    createAccount() {
      this.loading = true;
      if (this.pikeToken) {
        api
          .updateAccount(this.$store.getters.accountContextId, this.account)
          .then(() => {
            this.$store.dispatch('refreshUser').then(() => {
              EventBus.$emit('signup.account.done');
              this.loading = false;
            });
          })
          .catch((err) => {
            this.loading = false;
            this.$message({
              type: 'error',
              message: err,
            });
          });
      } else {
        api
          .createAccount(this.account)
          .then((response) => {
            this.$store.dispatch('refreshUser').then(() => {
              EventBus.$emit('signup.account.done', response.account);
              this.loading = false;
            });
          })
          .catch((err) => {
            this.loading = false;
            this.$message({
              type: 'error',
              message: err,
            });
          });
      }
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
