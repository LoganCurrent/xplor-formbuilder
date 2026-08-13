<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <div class="v2__heading">Landing Page Setup</div>
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <div style="margin-bottom: 1rem">
              Before you can use Landing Pages, we need some information about
              your account.
            </div>
            <BBForm @submit.prevent>
              <BBFormItem>
                <label for="url">Website URL</label>
                <ApolloInput
                  type="text"
                  id="url"
                  v-model.trim="setup.url"
                  placeholder="URL"
                  @input="($event) => validateField($event, 'url')"
                  :error="fieldErrors.url"
                />
              </BBFormItem>
              <BBFormItem>
                <label for="subdomain">Subdomain</label>
                <ApolloInput
                  type="text"
                  id="subdomain"
                  v-model.trim="setup.subdomain"
                  placeholder="Subdomain"
                  @input="handleSubdomainInput"
                  :error="fieldErrors.subdomain"
                />
                <div class="display-caption subdued">
                  Your subdomain will be used to create your Landing Pages URLs.
                  Your URLs will be in the format of
                  <b
                    >https://{{
                      setup.subdomain ? setup.subdomain : 'subdomain'
                    }}.brandbot-checkout.com</b
                  >. This is unique, lowercased and not editable once set.
                </div>
              </BBFormItem>
              <BBFormItem>
                <label for="waiver">Liability Waiver</label>
                <ApolloInput
                  multiline
                  v-model.trim="setup.waiver"
                  placeholder="Liability Waiver"
                  @input="($event) => validateField($event, 'waiver')"
                  :error="fieldErrors.waiver"
                />
                <div class="display-caption subdued">
                  Your waiver is used when your leads are creating a new
                  account.
                </div>
              </BBFormItem>
              <BBFormItem>
                <ApolloButton
                  variant="primary"
                  @click.stop="saveDetails"
                  :loading="loading"
                  :disabled="!allFieldsValid"
                  >Save</ApolloButton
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
import * as api from '@/api';

export default {
  props: ['account'],
  data() {
    return {
      loading: false,
      setup: {
        subdomain: JSON.parse(this.account.metadata).subdomain,
        url: this.account.website_url,
        waiver: this.account.liability_waiver,
        currency: this.account.currency,
      },
      rules: {
        subdomain: [
          {
            message:
              'A valid subdomain is required. Only alphanumeric characters, "-" and "_" are allowed.',
            validator: (value) => value && value.match(/^[0-9a-zA-Z-_]+$/),
          },
        ],
        url: [
          {
            message: 'We need a valid url for your website.',
            validator: (value) =>
              value &&
              value.match(
                /^(http:\/\/www\.|https:\/\/www\.|http:\/\/|https:\/\/)?[a-z0-9]+([-.]{1}[a-z0-9]+)*\.[a-z]{2,5}(:[0-9]{1,5})?(\/.*)?$/gm
              ),
          },
        ],
        waiver: [
          {
            message: 'We need a Liability Waiver.',
            validator: (value) => !!value,
          },
        ],
      },
      fieldErrors: {
        subdomain: '',
        url: '',
        waiver: '',
      },
    };
  },
  computed: {
    allFieldsValid() {
      for (const key in this.rules) {
        const rules = this.rules[key];
        const value = this.setup[key];
        const hasError = rules.some((rule) => !rule.validator(value));
        if (hasError) {
          return false;
        }
      }
      return true;
    },
  },
  methods: {
    validateField(value, field) {
      const rules = this.rules[field];
      const failedRule = rules.find((rule) => !rule.validator(value));
      this.fieldErrors[field] = failedRule ? failedRule.message : '';
    },
    handleSubdomainInput(value) {
      this.setup.subdomain = value?.toLowerCase() ?? '';
      this.validateField(value, 'subdomain');
    },
    closeModal() {
      this.$router.push('/apps/');
    },
    saveDetails() {
      this.loading = true;

      const payload = {
        website_url: this.setup.url,
        subdomain: this.setup.subdomain,
        liability_waiver: this.setup.waiver,
        currency: this.setup.currency,
      };

      api
        .updateAccount(this.account.id, payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
          location.reload();
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.modal .modal-body {
  max-height: 90vh;
  overflow-y: scroll;
}

.display-caption {
  line-height: 1.25rem;
}
</style>
