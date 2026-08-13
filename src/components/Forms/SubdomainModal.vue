<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <div data-test-main-header class="v2__heading">
              Hosted Page Setup
            </div>
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" data-test-close-modal />
            </div>
          </div>
          <div class="modal-body">
            <div data-test-info-header style="margin-bottom: 1rem">
              We need some information about your account before you can proceed
            </div>
            <BBForm @submit.prevent>
              <BBFormItem>
                <label data-test-url-label for="url">Website URL</label>
                <ApolloInput
                  data-test-url-input
                  type="text"
                  id="url"
                  v-model.trim="setup.url"
                  placeholder="URL"
                  @change="(value) => validateField(value, 'url')"
                  :error="fieldErrors.url"
                />
              </BBFormItem>
              <BBFormItem>
                <label data-test-subdomain-label for="subdomain"
                  >Subdomain</label
                >
                <ApolloInput
                  data-test-subdomain-input
                  type="text"
                  id="subdomain"
                  v-model.trim="setup.subdomain"
                  placeholder="Subdomain"
                  @change="handleSubdomainInput"
                  :error="fieldErrors.subdomain"
                />
                <div
                  data-test-subdomain-explain-text
                  class="display-caption subdued"
                >
                  It is common to use your own website domain for this.
                  <br />Your subdomain will be used to create your Hosted Pages
                  URLs. Your URLs will be in the format of
                  <b
                    >https://{{
                      setup.subdomain ? setup.subdomain : 'subdomain'
                    }}.brandbot.io</b
                  >. This is unique, lowercased and not editable once set.
                </div>
              </BBFormItem>
              <BBFormItem>
                <ApolloButton
                  data-test-save-button
                  variant="primary"
                  @click.stop="saveDetails"
                  :loading="loading"
                  :disabled="!isFormValid"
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
      },
      fieldErrors: {
        subdomain: '',
        url: '',
      },
    };
  },
  computed: {
    isFormValid() {
      return !this.fieldErrors.subdomain && !this.fieldErrors.url;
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
      this.$router.push('/apps');
    },
    saveDetails() {
      this.validateField(this.setup.subdomain, 'subdomain');
      this.validateField(this.setup.url, 'url');
      if (!this.isFormValid) {
        return;
      }

      this.loading = true;

      const payload = {
        website_url: this.setup.url,
        subdomain: this.setup.subdomain,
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
