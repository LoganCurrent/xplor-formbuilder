<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-body">
            <BBForm @submit.prevent>
              <h1>Franchisee Details</h1>
              <BBFormItem>
                <label for="name">Franchisee Name</label>
                <ApolloInput
                  id="name"
                  v-model="account.name"
                  placeholder="Franchisee Name"
                  @change="(value) => validateField(value, 'name')"
                  :error="fieldErrors.name"
                />
              </BBFormItem>
              <BBFormItem>
                <label for="website_url">Business URL</label>
                <ApolloInput
                  id="website_url"
                  v-model.trim="account.website_url"
                  placeholder="Business URL"
                  @change="(value) => validateField(value, 'website_url')"
                  :error="fieldErrors.website_url"
                />
              </BBFormItem>
              <BBFormItem>
                <label for="type">Timezone</label>
                <div>
                  <ApolloSelect
                    v-model="account.timezone"
                    filterable
                    placeholder="Timezone"
                    style="width: 100%"
                    :choices="timezoneChoices"
                    @change="(value) => validateField(value, 'timezone')"
                  />
                  <div v-if="fieldErrors.timezone" class="field-error">
                    {{ fieldErrors.timezone }}
                  </div>
                </div>
              </BBFormItem>
              <BBFormItem>
                <label for="type">Company Type</label>
                <div>
                  <ApolloSelect
                    v-model="account.type"
                    filterable
                    placeholder="Company Type"
                    style="width: 100%"
                    :choices="typeChoices"
                    @change="(value) => validateField(value, 'type')"
                    :error="fieldErrors.type"
                  />
                </div>
              </BBFormItem>
              <BBFormItem style="text-align: center; margin-top: 1.5rem">
                <ApolloButton
                  variant="primary"
                  :loading="loading"
                  @click.stop="confirmCreate"
                  :disabled="!isFormValid"
                  >Continue</ApolloButton
                >
                <ApolloButton variant="secondary" @click.stop="cancelCreate"
                  >Cancel</ApolloButton
                >
              </BBFormItem>
            </BBForm>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import EventBus from '@/event-bus';
import { newFranchiseeAccount } from '@/api';
import timezones from '@/data/timezones.json';

export default {
  props: ['franchise'],
  computed: {
    timezoneChoices() {
      return this.timezones.map((group) => ({
        groupName: group.group,
        options: group.zones.map((timezone) => ({
          label: timezone.name,
          value: timezone.value,
        })),
      }));
    },
    typeChoices() {
      return this.types.map((type) => ({
        label: type,
        value: type,
      }));
    },
    isFormValid() {
      return (
        !this.fieldErrors.name &&
        !this.fieldErrors.website_url &&
        !this.fieldErrors.timezone &&
        !this.fieldErrors.type &&
        this.account.name &&
        this.account.timezone &&
        this.account.type
      );
    },
  },
  data() {
    return {
      timezones,
      loading: false,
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
        website_url: '',
        type: '',
        timezone: null,
      },
      rules: {
        name: [
          {
            message: 'A company name is required',
            validator: (value) => !!value,
          },
        ],
        website_url: [
          {
            message: 'A valid url is required for your website URL.',
            validator: (value) =>
              value &&
              value.match(
                /^(http:\/\/www\.|https:\/\/www\.|http:\/\/|https:\/\/)?[a-z0-9]+([-.]{1}[a-z0-9]+)*\.[a-z]{2,5}(:[0-9]{1,5})?(\/.*)?$/gm
              ),
          },
        ],
        type: [
          {
            message: 'Please select a company type',
            validator: (value) => !!value,
          },
        ],
        timezone: [
          {
            message: 'Please pick a timezone',
            validator: (value) => !!value,
          },
        ],
      },
      fieldErrors: {
        name: '',
        website_url: '',
        type: '',
        timezone: '',
      },
    };
  },
  methods: {
    validateField(value, field) {
      const rules = this.rules[field];
      const failedRule = rules.find((rule) => !rule.validator(value));

      this.fieldErrors = {
        ...this.fieldErrors,
        [field]: failedRule?.message ?? '',
      };
    },
    cancelCreate() {
      EventBus.$emit('new_franchisee.close');
    },
    confirmCreate() {
      // Validate all fields before confirming
      this.validateField(this.account.name, 'name');
      this.validateField(this.account.website_url, 'website_url');
      this.validateField(this.account.timezone, 'timezone');
      this.validateField(this.account.type, 'type');

      if (!this.isFormValid) {
        return;
      }

      this.$confirm('Are you sure you want to create this Franchisee account?')
        .then(() => {
          this.createAccount();
        })
        .catch(() => {
          this.cancelCreate();
        });
    },
    createAccount() {
      this.loading = true;
      newFranchiseeAccount(this.account)
        .then((response) => {
          this.$store.dispatch('refreshUser').then(() => {
            this.$message({ type: 'success', message: response });
            window.location.href = '/signup';
          });
        })
        .catch(() => {
          this.loading = false;
          this.$message({
            type: 'error',
            message: 'Something wrong happened. Please try again later.',
          });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.modal-content {
  display: block !important;
  height: 100% !important;
}

.modal-dialog {
  max-width: none;
  margin: 0;
  height: 100%;
}

.modal .modal-content .modal-body {
  max-height: none;
}

h1 {
  font-size: 1.75rem;
  color: #00152a;
  margin-bottom: 2.5rem;
}

.bb-form {
  max-width: 500px;
  margin-left: auto;
  margin-right: auto;
  margin-top: 2rem;
}

.bb-form-item {
  margin-bottom: 1rem;
}
</style>
