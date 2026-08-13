<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div data-test-header class="modal-header">
            Create a Quick Landing Page
            <div
              data-test-close-button
              class="btn-close-wrapper"
              @click.stop="closeModal"
            >
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <div style="width: 50rem">
              <div style="margin-bottom: 1rem" v-if="showGoBackButton">
                <a
                  data-test-back-button
                  class="go-back"
                  href="#"
                  @click.prevent="previousStep"
                >
                  <ApolloIcon icon="chevron-left" /> Go Back
                </a>
              </div>
              <div
                data-test-step-one
                style="margin-bottom: 2rem"
                v-if="steps.one"
              >
                <div class="bb-row" style="margin-bottom: 1.25rem">
                  <div class="bb-col" style="width: 4.17%">
                    <span class="step-circle">1</span>
                  </div>
                  <div
                    data-test-sub-header
                    style="width: 95.83%"
                    class="v2__heading bb-col"
                  >
                    Do you want to use an existing Landing Page, or create a new
                    one?
                  </div>
                </div>
                <div class="bb-row">
                  <div class="bb-col" style="margin-left: 4.17%">
                    <ApolloChoicelist
                      v-model="type"
                      name="type"
                      :choices="[
                        { label: 'New Landing Page', value: 'new' },
                        { label: 'Existing Landing Page', value: 'existing' },
                      ]"
                    />
                  </div>
                </div>
              </div>

              <div
                data-test-existing-step-2
                style="margin-bottom: 2rem"
                v-if="steps.two && type === 'existing'"
              >
                <div class="bb-row" style="margin-bottom: 1.25rem">
                  <div class="bb-col" style="width: 4.17%">
                    <span class="step-circle">1</span>
                  </div>
                  <div
                    data-test-existing-step-2-header
                    style="width: 95.83%"
                    class="v2__heading bb-col"
                  >
                    Select an existing Landing Page
                  </div>
                </div>
                <div class="bb-row">
                  <div class="bb-col" style="margin-left: 4.17%; width: 100%">
                    <BBForm>
                      <BBFormItem>
                        <label data-test-existing-step-2-label
                          >Landing Pages</label
                        >
                        <ApolloSelect
                          data-test-existing-step-2-landing-select
                          v-model="landing_page"
                          placeholder="Select a Landing Page"
                          style="width: 100%; min-width: 280px; display: block"
                          value-key="id"
                          :choices="landingPageChoices"
                        />
                      </BBFormItem>
                    </BBForm>
                  </div>
                </div>
              </div>

              <div
                data-test-step-two-new
                style="margin-bottom: 2rem"
                v-if="steps.two && type === 'new'"
              >
                <div class="bb-row" style="margin-bottom: 1.25rem">
                  <div class="bb-col" style="width: 4.17%">
                    <span class="step-circle">2</span>
                  </div>
                  <div
                    data-test-new-step-2-header
                    style="width: 95.83%"
                    class="v2__heading bb-col"
                  >
                    What are you selling?
                  </div>
                </div>

                <div class="bb-row">
                  <div class="bb-col" style="margin-left: 4.17%">
                    <ApolloChoicelist
                      v-model="settings.saleType"
                      name="sale_type"
                      data-test-new-step-2-sale-type
                      :choices="[
                        { label: 'Pricing Option', value: 'pricing_option' },
                        { label: 'Contract', value: 'contract' },
                      ]"
                    />
                    <div class="options" v-if="settings.saleType">
                      <BBForm v-if="settings.saleType === 'pricing_option'">
                        <label>Select the Pricing Option</label>
                        <BBFormItem data-test-new-step-2-pricing-form-item>
                          <ApolloSelect
                            data-test-new-step-2-pricing-select
                            v-model="settings.pricing_option"
                            placeholder="Pricing Option"
                            value-key="id"
                            style="width: 100%"
                            :choices="pricingOptionChoices"
                          />
                        </BBFormItem>
                      </BBForm>

                      <BBForm v-if="settings.saleType === 'contract'">
                        <label>Select the Contract</label>
                        <BBFormItem>
                          <ApolloSelect
                            data-test-new-step-2-contract-select
                            v-model="settings.contract"
                            placeholder="Contract"
                            value-key="id"
                            style="width: 100%"
                            :choices="contractChoices"
                          />
                        </BBFormItem>
                      </BBForm>
                    </div>
                  </div>
                </div>

                <div v-if="settings.saleType === 'pricing_option'">
                  <div
                    class="bb-row"
                    style="margin-top: 2rem; margin-bottom: 1.25rem"
                  >
                    <div class="bb-col" style="width: 4.17%">
                      <span class="step-circle">3</span>
                    </div>
                    <div style="width: 95.83%" class="v2__heading bb-col">
                      Do you want to add a discount on this page?
                    </div>
                  </div>
                  <div class="bb-row">
                    <div class="bb-col" style="margin-left: 4.17%">
                      <div>
                        <ApolloChoicelist
                          v-model="settings.isDiscounted"
                          name="is_discounted"
                          data-test-new-step-3-discount
                          :choices="[
                            { label: 'Yes, add discount', value: true },
                            { label: 'No, keep full price', value: false },
                          ]"
                        />
                      </div>
                      <div class="options" v-if="settings.isDiscounted">
                        <BBForm>
                          <BBFormItem>
                            <label>How much of a discount?</label>
                            <ApolloInput
                              type="number"
                              data-test-new-step-3-discount-input
                              v-model.number="settings.discount"
                              placeholder="10"
                              pre="$"
                            />
                          </BBFormItem>
                        </BBForm>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div style="margin-bottom: 2rem" v-if="steps.three">
                <div class="bb-row" style="margin-bottom: 1.25rem">
                  <div class="bb-col" style="width: 4.17%">
                    <span class="step-circle">{{
                      settings.saleType === 'pricing_option' ? '4' : '3'
                    }}</span>
                  </div>
                  <div style="width: 95.83%" class="v2__heading bb-col">
                    Customize your Landing Page widget
                  </div>
                </div>

                <div class="bb-row">
                  <div class="bb-col" style="margin-left: 4.17%">
                    <div class="options">
                      <div class="bb-row">
                        <div class="bb-col" style="width: 45.83%">
                          <BBForm @submit.prevent>
                            <BBFormItem>
                              <label>Custom Name</label>
                              <ApolloInput
                                type="text"
                                data-test-new-step-4-name-input
                                v-model="settings.name"
                                placeholder="Custom Name"
                                @change="
                                  (value) => validateField(value, 'name')
                                "
                                :error="fieldErrors.name"
                              />
                            </BBFormItem>
                            <BBFormItem>
                              <label>Custom Description</label>
                              <ApolloInput
                                type="text"
                                data-test-new-step-4-description-input
                                v-model="settings.description"
                                placeholder="Custom Description"
                              />
                              <div class="display-caption subdued">
                                Optional
                              </div>
                            </BBFormItem>
                            <BBFormItem>
                              <label>Button Text</label>
                              <ApolloInput
                                type="text"
                                data-test-new-step-4-button
                                v-model="settings.button_text"
                                placeholder="Button Text"
                                @change="
                                  (value) => validateField(value, 'button_text')
                                "
                                :error="fieldErrors.button_text"
                              />
                            </BBFormItem>
                            <BBFormItem>
                              <label>Button Color</label>
                              <div>
                                <ApolloInputColor
                                  data-test-new-step-4-button-color
                                  size="medium"
                                  v-model="settings.button_color"
                                  @change="
                                    (value) =>
                                      validateField(value, 'button_color')
                                  "
                                  :error="fieldErrors.button_color"
                                />
                              </div>
                            </BBFormItem>
                          </BBForm>
                        </div>
                        <div class="bb-col" style="width: 50%">
                          <div
                            class="preview"
                            v-if="settings.pricing_option || settings.contract"
                          >
                            <BbCard
                              class="bb-card"
                              :body-style="{ 'padding-bottom': 0 }"
                            >
                              <div
                                data-test-new-step-4-preview-name
                                class="name"
                              >
                                {{ settings.name }}
                              </div>
                              <div
                                data-test-new-step-4-preview-description
                                class="description"
                              >
                                {{ settings.description }}
                              </div>
                              <div
                                data-test-new-step-4-preview-pricing
                                class="pricing"
                                v-if="!settings.discount"
                              >
                                {{ price }}
                              </div>
                              <div class="pricing" v-if="settings.discount">
                                <span class="old">{{ price }}</span
                                >{{ priceWithDiscount }}
                              </div>
                              <ApolloButton
                                data-test-new-step-4-preview-button
                                native-type="button"
                                variant="primary"
                                :style="
                                  'width: 100%; background-color: ' +
                                  settings.button_color +
                                  '; border-color: ' +
                                  settings.button_color
                                "
                                >{{ settings.button_text }}</ApolloButton
                              >
                              <div
                                class="footer"
                                v-if="!settings.phone && settings.email"
                              >
                                Need help? Email us at
                                <a :href="'mailto:' + settings.email">{{
                                  settings.email
                                }}</a>
                              </div>
                              <div
                                class="footer"
                                v-if="settings.phone && !settings.email"
                              >
                                Need help? Call us at
                                <a
                                  :href="'tel:' + settings.phone"
                                  target="_blank"
                                  >{{ settings.phone }}</a
                                >
                              </div>
                              <div
                                class="footer"
                                v-if="settings.phone && settings.email"
                              >
                                Need help? Email us at
                                <a
                                  :href="'mailto:' + settings.email"
                                  target="_blank"
                                  >{{ settings.email }}</a
                                >
                                or call us at
                                <a
                                  :href="'tel:' + settings.phone"
                                  target="_blank"
                                  >{{ settings.phone }}</a
                                >
                              </div>
                            </BbCard>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div style="margin-bottom: 2rem" v-if="steps.four">
                <div class="bb-row" style="margin-bottom: 1.25rem">
                  <div class="bb-col" style="width: 4.17%">
                    <span class="step-circle">{{
                      settings.saleType === 'pricing_option' ? '5' : '4'
                    }}</span>
                  </div>
                  <div style="width: 95.83%" class="v2__heading bb-col">
                    Finally, name this Landing Page
                  </div>
                </div>
                <div class="bb-row">
                  <div class="bb-col" style="margin-left: 4.17%">
                    <BBForm @submit.prevent>
                      <BBFormItem>
                        <ApolloInput
                          data-test-new-step-5-subdomain
                          placeholder="example.html"
                          v-model="settings.vanity"
                          :pre="`https://${contextAccount.account_emails_metadata.subdomain}.brandbot-checkout.com/`"
                          @change="(value) => validateField(value, 'vanity')"
                          :error="fieldErrors.vanity"
                        />
                      </BBFormItem>
                      <CustomAlert
                        title="This has to be unique and cannot be changed once published"
                        type="info"
                        show-icon
                      ></CustomAlert>
                    </BBForm>
                  </div>
                </div>
              </div>

              <div class="bb-row">
                <div class="bb-col" style="margin-left: 4.17%">
                  <ApolloButton
                    data-test-existing-next-button
                    variant="primary"
                    @click="nextStep"
                    v-if="type === 'existing'"
                  >
                    {{ steps.two ? 'Pick' : 'Next' }}
                  </ApolloButton>
                  <ApolloButton
                    data-test-new-next-button
                    variant="primary"
                    @click="nextStep"
                    v-if="type === 'new'"
                    >{{ steps.four ? 'Create' : 'Next' }}</ApolloButton
                  >
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';

export default {
  props: ['name'],
  data() {
    return {
      landing_page: null,
      landing_pages: [],
      steps: {
        one: true,
        two: false,
        three: false,
        four: false,
      },
      type: 'new',
      settings: {
        customerType: 'existing',
        saleType: null,
        pricing_option: null,
        pricing_options: [],
        contract: null,
        contracts: [],
        isDiscounted: false,
        discount: null,
        name: '',
        description: '',
        button_text: 'Buy now',
        button_color: 'var(--xpl-color-secondary-lm)',
        email: this.$store.state.user.email,
        phone: '',
        vanity: this.slugify(this.name),
      },
      rules: {
        name: [
          {
            message: 'Name is required',
            validator: (value) => !!value,
          },
        ],
        button_text: [
          {
            message: 'Button text is required',
            validator: (value) => !!value,
          },
        ],
        button_color: [
          {
            message: 'Button needs a color',
            validator: (value) => !!value,
          },
        ],
        vanity: [
          {
            message:
              'A valid url is required. Only alphanumeric characters, "-" and "_" are allowed.',
            validator: (value) => value && value.match(/^[0-9a-zA-Z-_]+$/),
          },
        ],
      },
      fieldErrors: {
        name: '',
        button_text: '',
        button_color: '',
        vanity: '',
      },
    };
  },
  created() {
    this.fetchLandingPages();
    this.fetchPricingOptions();
    this.fetchContracts();
    if (this.contextAccount.active_vendors.indexOf('marianatek') > -1) {
      this.type = 'existing';
      this.steps.one = false;
      this.steps.two = true;
    }
  },
  watch: {
    // eslint-disable-next-line
    'settings.pricing_option': function () {
      this.settings.name = this.settings.pricing_option.name;
    },
    // eslint-disable-next-line
    'settings.contract': function () {
      this.settings.name = this.settings.contract.name;
    },
  },
  computed: {
    // URL-aware context account (BTQ2-151 / T85): follow the tab's URL account
    // via contextAccount so vendor gating, currency and subdomain reads resolve
    // from the URL account when multiAccountEnabled is on.
    contextAccount() {
      return this.$store.getters.contextAccount;
    },
    showGoBackButton() {
      if (this.steps.one) {
        return false;
      } else if (
        this.contextAccount.active_vendors.indexOf('marianatek') > -1
      ) {
        return false;
      }
      return true;
    },
    landingPageChoices() {
      return this.landing_pages.map((item) => ({
        label: item.name,
        value: item,
      }));
    },
    pricingOptionChoices() {
      return this.settings.pricing_options.map((item) => ({
        label: `${item.name} - ${this.$filters.prettyCurrency(item.price)} -- ID: ${item.id}`,
        value: item,
      }));
    },
    contractChoices() {
      return this.settings.contracts.map((item) => ({
        label: `${item.name} - ${this.$filters.prettyCurrency(item.price)} -- ID: ${item.id}`,
        value: item,
      }));
    },
    price() {
      if (!this.settings.pricing_option && !this.settings.contract) {
        return null;
      }

      if (this.settings.contract) {
        return Number(this.settings.contract.price).toLocaleString(undefined, {
          style: 'currency',
          currency: this.contextAccount.currency,
        });
      }

      return Number(this.settings.pricing_option.price).toLocaleString(
        undefined,
        {
          style: 'currency',
          currency: this.contextAccount.currency,
        }
      );
    },
    priceWithDiscount() {
      if (!this.settings.pricing_option) {
        return null;
      }

      return Number(
        this.settings.pricing_option.price - this.settings.discount
      ).toLocaleString(undefined, {
        style: 'currency',
        currency: this.contextAccount.currency,
      });
    },
  },
  methods: {
    validateField(value, field) {
      const rules = this.rules[field];
      const failedRule = rules.find((rule) => !rule.validator(value));
      this.fieldErrors[field] = failedRule ? failedRule.message : '';
    },
    isAppearanceFormValid() {
      for (const key of ['name', 'button_text', 'button_color']) {
        const rules = this.rules[key];
        const value = this.settings[key];
        const hasError = rules.some((rule) => !rule.validator(value));
        if (hasError) {
          return false;
        }
      }
      return true;
    },
    isVanityFormValid() {
      return !this.fieldErrors.vanity && this.settings.vanity;
    },
    slugify(str) {
      str = str.replace(/^\s+|\s+$/g, '');
      str = str.toLowerCase();

      const from = 'åàáãäâèéëêìíïîòóöôùúüûñç·/_,:;';
      const to = 'aaaaaaeeeeiiiioooouuuunc------';

      // eslint-disable-next-line
      for (let i = 0, l = from.length; i < l; i++) {
        str = str.replace(new RegExp(from.charAt(i), 'g'), to.charAt(i));
      }

      str = str
        .replace(/[^a-z0-9 -]/g, '') // remove invalid chars
        .replace(/\s+/g, '-') // collapse whitespace and replace by -
        .replace(/-+/g, '-'); // collapse dashes

      return str;
    },
    closeModal() {
      EventBus.$emit('landing_page.close');
    },
    previousStep() {
      if (this.steps.four) {
        this.steps.four = false;
        this.steps.three = true;
        return;
      }

      if (this.steps.three) {
        this.steps.three = false;
        this.steps.two = true;
        return;
      }

      if (this.steps.two) {
        this.steps.two = false;
        this.steps.one = true;
      }
    },
    nextStep() {
      if (this.steps.one) {
        this.steps.one = false;
        this.steps.two = true;
        return;
      }

      if (this.steps.two) {
        if (this.type === 'existing') {
          EventBus.$emit('landing_page.link', this.landing_page.url);
          this.$nextTick(() => {
            this.closeModal();
          });
          return;
        }

        if (!this.settings.saleType) {
          this.$message({ type: 'error', message: 'Please make a selection' });
          return;
        }

        if (
          this.settings.saleType === 'pricing_option' &&
          !this.settings.pricing_option
        ) {
          this.$message({
            type: 'error',
            message: 'Please choose a Pricing Option',
          });
          return;
        }

        if (this.settings.saleType === 'contract' && !this.settings.contract) {
          this.$message({ type: 'error', message: 'Please choose a Contract' });
          return;
        }
        this.steps.two = false;
        this.steps.three = true;
        return;
      }

      if (this.steps.three) {
        if (!this.isAppearanceFormValid()) {
          return;
        }

        this.steps.three = false;
        this.steps.four = true;
        return;
      }

      if (this.steps.four) {
        // Validate vanity form fields
        this.validateField(this.settings.vanity, 'vanity');

        if (!this.isVanityFormValid()) {
          return;
        }

        const payload = {
          name: this.settings.vanity,
          quick: true,
          settings: {
            selectedTemplate: 1,
            customerType: this.settings.customerType,
            saleType: this.settings.saleType,
            pricing_option: this.settings.pricing_option,
            contract: this.settings.contract,
            isDiscounted: this.settings.isDiscounted,
            discount: this.settings.discount,
            name: this.settings.name,
            description: this.settings.description,
            button_text: this.settings.button_text,
            button_color: this.settings.button_color,
            email: this.settings.email,
            phone: this.settings.phone,
            vanity: this.settings.vanity,
          },
        };
        api
          .createCheckoutFlow(payload)
          .then((response) => {
            EventBus.$emit('landing_page.link', response.checkoutflow.url);
            this.$nextTick(() => {
              this.closeModal();
            });
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
      }
    },
    fetchLandingPages() {
      api
        .checkoutFlows()
        .then((response) => {
          this.landing_pages = response.checkoutflows;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchPricingOptions() {
      api
        .getCheckoutFlowPricingOptions()
        .then((response) => {
          this.settings.pricing_options = response.pricing_options;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchContracts() {
      api
        .getContracts()
        .then((response) => {
          this.settings.contracts = response.contracts;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.modal-dialog {
  max-width: 100vw;
  margin: 0;
}

.modal-content {
  height: 100vh;
  border-radius: 0;
}

.modal .modal-content .modal-body {
  max-height: none;
}

.modal-body {
  padding-top: 2.5rem;
  display: flex;
  justify-content: center;
}

.options {
  padding: 1.25rem;
  background-color: #f5f8fb;
  margin-top: 0.75rem;
}

.preview {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding-top: 1.875rem;
  padding-bottom: 1.875rem;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
  background-color: #f3f7f9;
  margin-right: -20px;
  margin-top: -20px;
  margin-bottom: -20px;
  min-height: 60vh;
}

.preview .bb-card {
  width: 100%;
}

.preview .bb-card .bb-card__body {
  padding-bottom: 0;
}

.preview .name {
  font-size: 1.125rem;
  font-weight: 700;
  color: rgb(0, 21, 42);
  margin-bottom: 0.5rem;
}

.preview .description {
  font-size: 1rem;
  line-height: 1.5;
  color: rgb(0, 21, 42);
  margin-bottom: 1.5rem;
}

.preview .pricing {
  margin-bottom: 2.5rem;
  font-size: 1.25rem;
  font-weight: 700;
  color: rgb(0, 21, 42);
}

.preview .pricing .old {
  text-decoration: line-through;
  color: rgb(97, 112, 128);
  margin-right: 0.5rem;
}

.preview .footer {
  margin-top: 1rem;
  padding: 1rem;
  background-color: var(--xpl-color-background-lm);
  font-size: 0.625rem;
  font-weight: 700;
  color: rgb(97, 112, 128);
  text-align: center;
  margin-right: -20px;
  margin-left: -20px;
}

.preview .footer a {
  color: #2e4457;
  text-decoration: underline;
}

::v-deep .custom-alert__title {
  font-weight: 300;
}
</style>
