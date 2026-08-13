<template>
  <div>
    <BbCard class="bb-card" v-loading="settings.optionsSaving">
      <div class="display-small" style="margin-bottom: 2rem">
        Landing Page Options
      </div>
      <div class="section">
        <div class="v2__heading">
          {{
            isBarre3Account
              ? 'This landing page is only for existing customers.'
              : 'Is this for new or existing customers?'
          }}
        </div>
        <ApolloChoicelist
          v-model="settings.customerType"
          name="customer_type"
          :disabled="isViewOnly"
          :choices="customerTypeChoices"
        />
      </div>

      <div class="section">
        <div class="v2__heading">What are you selling?</div>

        <div v-if="activeVendor === 'mindbody'">
          <ApolloChoicelist
            v-model="settings.saleType"
            name="sale_type_mindbody"
            :choices="[
              { label: 'Pricing Option', value: 'pricing_option' },
              { label: 'Contract', value: 'contract' },
            ]"
          />
          <div class="options" v-if="settings.saleType">
            <BBForm v-if="settings.saleType === 'pricing_option'">
              <label>Select the Pricing Option</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="settings.pricing_option"
                  filterable
                  placeholder="Pricing Option"
                  value-key="id"
                  popper-class="hq-select-popper"
                  style="width: 100%"
                  :choices="pricingChoices"
                />
              </BBFormItem>
            </BBForm>

            <BBForm v-if="settings.saleType === 'contract'">
              <label>Select the Contract</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="settings.contract"
                  filterable
                  placeholder="Contract"
                  value-key="id"
                  popper-class="hq-select-popper"
                  style="width: 100%"
                  :choices="contractChoices"
                />
              </BBFormItem>
            </BBForm>
          </div>
        </div>

        <div v-if="activeVendor === 'marianatek'">
          <ApolloChoicelist
            v-model="settings.saleType"
            name="sale_type_mt"
            :disabled="isViewOnly"
            :choices="mtSaleTypeChoices"
          />
          <div class="options" v-if="settings.saleType">
            <div>
              <BBForm v-if="settings.saleType === 'credit'">
                <ApolloInfiniteSelect
                  v-model="settings.product"
                  label="Select the Credit"
                  :options="settings.credits"
                  placeholder="Credit"
                  value-key="id"
                  label-key="name"
                  :disabled="isViewOnly"
                  :loading="productPagination.credits.loading"
                  :show-loading-option="true"
                  :remote-method="
                    (query) => handleRemoteSearch(query, 'credits')
                  "
                  @visible-change="
                    (visible) => handleDropdownVisibleChange(visible, 'credits')
                  "
                  @scroll-to-bottom="() => handleScrollToBottom('credits')"
                >
                  <template #option="{ item }">
                    <span>{{ item.name }}</span>
                    <span class="display-caption subdued pull-right">
                      {{ $filters.prettyCurrency(item.price) }}
                    </span>
                  </template>
                </ApolloInfiniteSelect>
              </BBForm>

              <BBForm v-if="settings.saleType === 'membership'">
                <ApolloInfiniteSelect
                  v-model="settings.product"
                  label="Select the Membership"
                  :options="settings.memberships"
                  placeholder="Membership"
                  value-key="id"
                  label-key="name"
                  :disabled="isViewOnly"
                  :loading="productPagination.memberships.loading"
                  :show-loading-option="true"
                  :remote-method="
                    (query) => handleRemoteSearch(query, 'memberships')
                  "
                  @visible-change="
                    (visible) =>
                      handleDropdownVisibleChange(visible, 'memberships')
                  "
                  @scroll-to-bottom="() => handleScrollToBottom('memberships')"
                >
                  <template #option="{ item }">
                    <span>{{ item.name }}</span>
                    <span class="display-caption subdued pull-right">
                      {{ $filters.prettyCurrency(item.price) }}
                    </span>
                  </template>
                </ApolloInfiniteSelect>
              </BBForm>
              <BBForm v-if="settings.saleType === 'product'">
                <ApolloInfiniteSelect
                  v-model="settings.product"
                  label="Select the Product"
                  :options="settings.products"
                  placeholder="Product"
                  value-key="id"
                  label-key="name"
                  :disabled="isViewOnly"
                  :loading="productPagination.products.loading"
                  :show-loading-option="true"
                  :remote-method="
                    (query) => handleRemoteSearch(query, 'products')
                  "
                  @visible-change="
                    (visible) =>
                      handleDropdownVisibleChange(visible, 'products')
                  "
                  @scroll-to-bottom="() => handleScrollToBottom('products')"
                >
                  <template #option="{ item }">
                    <span>{{ item.name }}</span>
                    <span class="display-caption subdued pull-right">
                      {{ $filters.prettyCurrency(item.price) }}
                    </span>
                  </template>
                </ApolloInfiniteSelect>
              </BBForm>
            </div>
          </div>
          <div class="display-caption" v-if="!isViewOnly">
            <span v-if="!refreshLoading"
              ><a href="#" @click.prevent="triggerDataRefresh">Click here</a> to
              trigger a data refresh.</span
            >
            <span v-if="refreshLoading">Loading...</span>
          </div>
        </div>
      </div>

      <CustomAlert
        :closable="false"
        title="Different Prices"
        description="Your Pricing Option has a different Online Price than the default one. We take the Online Price into account when building your Landing Page. Please update it by going into your MINDBODY Portal."
        type="warning"
        v-if="showPriceDifferentAlert"
        style="margin-bottom: 1rem"
      ></CustomAlert>

      <div class="section" v-if="settings.saleType === 'pricing_option'">
        <div class="v2__heading">
          Do you want to add a discount to this package?
        </div>
        <div>
          <ApolloChoicelist
            v-model="settings.isDiscounted"
            name="is_discounted_pricing"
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
                v-model.number="settings.discount"
                placeholder="10"
                pre="$"
              />
            </BBFormItem>
          </BBForm>
        </div>
      </div>

      <div
        class="section"
        v-if="settings.product && settings.product.is_discountable"
      >
        <div class="v2__heading">
          Do you want to add a discount to this package?
        </div>
        <div>
          <ApolloChoicelist
            v-model="settings.isDiscounted"
            name="is_discounted_product"
            :disabled="isViewOnly"
            :choices="[
              { label: 'Yes, add discount', value: true },
              { label: 'No, keep full price', value: false },
            ]"
          />
        </div>
        <div class="options" v-if="settings.isDiscounted">
          <BBForm>
            <BBFormItem>
              <label>Select Discount</label>
              <ApolloSelect
                v-model="settings.discount_code"
                filterable
                placeholder="Discount"
                popper-class="hq-select-popper"
                style="width: 100%"
                :disabled="isViewOnly"
                data-test-mt-discount
                :choices="discountChoices"
              />
            </BBFormItem>
          </BBForm>
        </div>
      </div>

      <div class="section" v-if="settings.saleType === 'contract'">
        <div class="v2__heading">
          Do you want to allow customers to select a custom Start Date?
        </div>
        <div>
          <ApolloChoicelist
            v-model="settings.isCustomStartDate"
            name="is_custom_start_date"
            :choices="[
              { label: 'Yes', value: true },
              { label: 'No', value: false },
            ]"
          />
        </div>
      </div>
      <div
        class="section"
        v-if="settings.saleType === 'contract' && settings.isCustomStartDate"
      >
        <div class="v2__heading">
          Should customers get charged immediately or on Contract Start Date?
        </div>
        <div>
          <ApolloChoicelist
            v-model="settings.isChargedImmediately"
            name="is_charged_immediately"
            :choices="[
              { label: 'Immediately', value: true },
              { label: 'On Start Date', value: false },
            ]"
          />
        </div>
      </div>

      <div
        class="section"
        v-if="settings.saleType === 'contract' && settings.contract"
      >
        <div class="v2__heading">
          Do you want to display the price including tax or not?
        </div>
        <div>
          <ApolloChoicelist
            v-model="settings.displayInclusiveTax"
            name="display_inclusive_tax"
            :choices="[
              { label: 'Yes', value: true },
              { label: 'No', value: false },
            ]"
          />
        </div>
      </div>
      <div
        class="section"
        v-if="settings.saleType === 'contract' && settings.contract"
      >
        <div class="v2__heading">
          Do you want to assign sales of this Contract to a specific Staff
          Member?
        </div>
        <div>
          <ApolloChoicelist
            v-model="settings.assignStaff"
            name="assign_staff"
            :choices="[
              { label: 'Yes', value: true },
              { label: 'No', value: false },
            ]"
          />
        </div>
        <BBForm v-if="settings.assignStaff">
          <BBFormItem>
            <label>Select Staff Member</label>
            <ApolloSelect
              v-model="settings.salesRep"
              filterable
              placeholder="Staff Member"
              popper-class="hq-select-popper"
              style="width: 100%"
              :choices="staffChoices"
            />
          </BBFormItem>
        </BBForm>
      </div>

      <div
        class="toggle-container"
        v-if="
          activeVendor === 'marianatek' &&
          $store.getters.featureFlags.includeTaxInLandingPages
        "
      >
        <label class="mb-0"
          >Would you like to display prices inclusive of tax?</label
        >
        <div class="display-caption subdued tax-hint">
          Need to double-check your tax rates? Visit our
          <a
            href="https://support.marianatek.com/en/articles/7892191-how-can-i-change-the-tax-rates-on-a-product"
            target="_blank"
            rel="noopener noreferrer"
            class="knowledge-base-link"
            >Knowledge Base</a
          >
          for more information.
        </div>
        <ApolloToggle v-model="settings.displayInclusiveTax" />
      </div>

      <ApolloButton
        ref="options-save-button"
        variant="primary"
        @click.stop="saveOptions"
        :disabled="
          !settings.customerType ||
          !settings.saleType ||
          !paymentGatewayCheck ||
          isViewOnly ||
          checkoutflow.deleted_at
        "
      >
        {{ !paymentGatewayCheck ? 'Fetching payment gateway id...' : 'Save' }}
      </ApolloButton>
    </BbCard>
    <BbCard class="bb-card" v-loading="settings.appearanceSaving">
      <div class="bb-row">
        <div class="bb-col" style="width: 45.83%">
          <div class="display-small" style="margin-bottom: 2rem">
            Appearance
          </div>

          <BBForm @submit.prevent>
            <BBFormItem>
              <label>Custom Name</label>
              <ApolloInput
                type="text"
                v-model="settings.name"
                placeholder="Custom Name"
                :disabled="isViewOnly"
                data-test-custom-name
              />
            </BBFormItem>
            <BBFormItem>
              <ApolloNumberOrMergeTagInput
                v-model="settings.description"
                :mergeTags="descriptionMergeTags"
                @input="onDescriptionInput"
                @change="onDescriptionChange"
                @clear="onDescriptionClear"
                type="string"
                placeholder="Custom Description"
                :disabled="isViewOnly"
                label="Custom Description"
              />
              <div class="display-caption subdued">Optional</div>
            </BBFormItem>
            <BBFormItem
              v-if="activeVendor === 'marianatek'"
              :class="!discountInputError ? 'no-errors' : ''"
            >
              <ApolloNumberOrMergeTagInput
                v-model="discountInput"
                :mergeTags="discountMergeTags"
                @change="onDiscountChange"
                type="number"
                label="Add a Display Discount"
                description="Type [% to insert a merge tag or type a numeric discount. This is for display purposes only."
                :disabled="isViewOnly"
                :error="discountInputError"
                @clear="onDiscountClear"
              />
            </BBFormItem>
            <BBFormItem>
              <label>Button Text</label>
              <ApolloInput
                type="text"
                v-model="settings.button_text"
                placeholder="Button Text"
                :disabled="isViewOnly"
                data-test-btn-txt
                @change="($event) => validateField($event, 'button_text')"
                :error="fieldErrors.button_text"
              />
            </BBFormItem>
            <BBFormItem>
              <label>Button Color</label>
              <div>
                <ApolloInputColor
                  size="medium"
                  v-model="settings.button_color"
                  :disabled="isViewOnly"
                  data-test-colour-btn
                  @change="($event) => validateField($event, 'button_color')"
                  :error="fieldErrors.button_color"
                />
              </div>
            </BBFormItem>
            <BBFormItem>
              <label>Help Phone Number</label>
              <ApolloInput
                type="text"
                v-model="settings.phone"
                placeholder="Phone Number"
                :disabled="isViewOnly"
                data-test-phn-btn
              />
            </BBFormItem>
            <BBFormItem>
              <label>Help Email Address</label>
              <ApolloInput
                type="email"
                v-model="settings.email"
                placeholder="Email Address"
                :disabled="isViewOnly"
                data-test-email-btn
                @change="($event) => validateField($event, 'email')"
                :error="fieldErrors.email"
              />
            </BBFormItem>
          </BBForm>
        </div>
        <div class="bb-col" style="width: 50%; margin-left: 4.17%">
          <div
            class="preview"
            v-if="
              settings.pricing_option || settings.contract || settings.product
            "
          >
            <BbCard class="bb-card" :body-style="{ 'padding-bottom': 0 }">
              <div class="name">{{ settings.name }}</div>
              <div
                v-if="$store.getters.featureFlags.mergeTagsInLandingPage"
                class="description"
              >
                {{ resolvedDescription }}
              </div>
              <div v-else class="description">{{ settings.description }}</div>
              <div class="pricing">
                <div
                  v-if="
                    !settings.discount &&
                    !parsedDisplayPrice &&
                    !settings.discountMergeTag
                  "
                >
                  {{ price }}
                </div>
                <div
                  v-if="
                    settings.discount ||
                    parsedDisplayPrice ||
                    settings.discountMergeTag
                  "
                >
                  <span class="old">{{ price }}</span
                  >{{ priceWithDiscount }}
                </div>
                <div
                  v-if="
                    activeVendor === 'marianatek' &&
                    $store.getters.featureFlags.includeTaxInLandingPages
                  "
                  class="text-muted include-tax"
                >
                  <span v-if="settings.displayInclusiveTax"
                    >Price includes tax</span
                  >
                  <span v-else>Price does not include tax </span>
                </div>
              </div>
              <button
                class="xpl-button xpl-button--secondary"
                :style="
                  'background-color: ' +
                  settings.button_color +
                  '; border-color: ' +
                  settings.button_color
                "
              >
                {{ settings.button_text }}
              </button>
              <div class="footer" v-if="!settings.phone && settings.email">
                Need help? Email us at
                <a :href="'mailto:' + settings.email">{{ settings.email }}</a>
              </div>
              <div class="footer" v-if="settings.phone && !settings.email">
                Need help? Call us at
                <a :href="'tel:' + settings.phone" target="_blank">{{
                  settings.phone
                }}</a>
              </div>
              <div class="footer" v-if="settings.phone && settings.email">
                Need help? Email us at
                <a :href="'mailto:' + settings.email" target="_blank">{{
                  settings.email
                }}</a>
                or call us at
                <a :href="'tel:' + settings.phone" target="_blank">{{
                  settings.phone
                }}</a>
              </div>
            </BbCard>
          </div>
        </div>
      </div>

      <ApolloButton
        variant="primary"
        @click.stop="saveAppearance"
        :disabled="
          isViewOnly || checkoutflow.deleted_at || !validAppearanceForm
        "
        data-test-sav-appearence-btn
      >
        Save
      </ApolloButton>
    </BbCard>

    <BbCard class="bb-card" v-loading="settings.vanitySaving">
      <div class="display-small" style="margin-bottom: 2rem">
        Landing Page Settings
      </div>
      <div class="section">
        <div class="v2__heading">Choose the url for your landing page</div>
        <BBForm @submit.prevent>
          <BBFormItem>
            <ApolloInput
              placeholder="example.html"
              v-model="settings.vanity"
              :disabled="isViewOnly"
              data-test-vanity-url
              :pre="`https://${checkoutflow.subdomain}.brandbot-checkout.com/`"
              post=".html"
              @change="($event) => validateField($event, 'vanity')"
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

      <div class="section">
        <div class="v2__heading">
          Do you want to send a customer to another page after a successful
          purchase?
        </div>
        <div>
          <ApolloChoicelist
            v-model="settings.redirect"
            name="redirect"
            :disabled="isViewOnly"
            data-test-redirect
            :choices="[
              { label: 'Yes, redirect to another webpage', value: true },
              { label: 'No, just show a success message', value: false },
            ]"
          />
        </div>
        <div class="options" v-if="settings.redirect !== null">
          <BBForm v-if="settings.redirect">
            <BBFormItem>
              <ApolloNumberOrMergeTagInput
                v-model="settings.link"
                :mergeTags="redirectMergeTags"
                type="string"
                :exclusiveMergeTag="true"
                placeholder="Enter URL"
                label="Redirect user to"
                description="or type [% to insert merge tags"
                inputClass="white-bg-input"
                @change="($event) => validateField($event, 'link')"
                :error="fieldErrors.link || redirectUrlError"
                @clear="() => (settings.link = '')"
                :disabled="isViewOnly"
              />
            </BBFormItem>
          </BBForm>
          <BBForm v-if="!settings.redirect">
            <BBFormItem>
              <label>What should the success message say?</label>
              <ApolloInput
                type="text"
                v-model="settings.success"
                placeholder="Thank you for your purchase!"
                :disabled="isViewOnly"
              />
            </BBFormItem>
          </BBForm>
        </div>
      </div>

      <ApolloButton
        variant="primary"
        @click.stop="saveVanity"
        :disabled="
          isViewOnly ||
          fieldErrors.link ||
          redirectUrlError ||
          checkoutflow.deleted_at
        "
        data-test-stng-save-btn
        >Save</ApolloButton
      >
    </BbCard>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import ApolloNumberOrMergeTagInput from '@/components/lib/ApolloNumberOrMergeTagInput.vue';
import ApolloInfiniteSelect from '@/components/lib/ApolloInfiniteSelect.vue';
import redirectUrlValidation from '@/mixins/redirectUrlValidation';
import checkoutSettingsMixin from '@/mixins/checkoutSettingsMixin';
import { isValidUrlOrMergeTag } from '@/utils/urlValidation';
import ApolloToggle from '@/components/lib/ApolloToggle.vue';

export default {
  mixins: [redirectUrlValidation, checkoutSettingsMixin],
  props: ['checkoutflow'],
  components: {
    ApolloNumberOrMergeTagInput,
    ApolloInfiniteSelect,
    ApolloToggle,
  },
  data() {
    return {
      activeVendor: this.$store.state.user.current_account.active_vendors[0],
      showPriceDifferentAlert: false,
      refreshLoading: false,
      paymentGatewayCheck:
        this.$store.state.user.current_account.active_vendors[0] !==
        'marianatek',
      resolvedDescription: '',
      productPagination: {
        credits: {
          offset: 0,
          limit: 50,
          hasMore: true,
          loading: false,
          searchQuery: '',
        },
        memberships: {
          offset: 0,
          limit: 50,
          hasMore: true,
          loading: false,
          searchQuery: '',
        },
        products: {
          offset: 0,
          limit: 50,
          hasMore: true,
          loading: false,
          searchQuery: '',
        },
      },
      searchDebounceTimers: {},
      settings: {
        displayInclusiveTax: false,
        vanitySaving: false,
        optionsSaving: false,
        appearanceSaving: false,
        customerType: 'existing',
        saleType: null,
        pricing_option: null,
        pricing_options: [],
        contract: null,
        contracts: [],
        product: null,
        shared_gateway_id: null,
        credits: [],
        memberships: [],
        products: [],
        gateways: [],
        discounts: [],
        discount_code: null,
        isDiscounted: false,
        discountType: 'existing',
        discount: null,
        name: '',
        description: '',
        displayPrice: null,
        button_text: 'Buy now',
        button_color: 'var(--xpl-color-secondary-lm)',
        email: this.$store.state.user.email,
        phone: '',
        vanity: '',
        redirect: false,
        link: null,
        success: 'Thank you for your purchase!',
        isCustomStartDate: false,
        isChargedImmediately: true,
        assignStaff: false,
        salesRep: null,
        staffes: [],
        discountMergeTag: null,
        tax_rate: null,
        min_applicable_price: null,
      },
      rules: {
        button_text: [
          {
            message: 'Please provide button text.',
            validator: (value) => {
              return !!value;
            },
          },
        ],
        button_color: [
          {
            message: 'Please pick a button color.',
            validator: (value) => {
              return !!value;
            },
          },
        ],
        email: [
          {
            message: 'Please fill out a valid help email address.',
            validator: (value) => {
              return (
                value &&
                /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(value)
              );
            },
          },
        ],
        vanity: [
          {
            message:
              'Please enter a valid vanity URL. Only alphanumeric characters, "-" and "_" are allowed.',
            validator: (value) => {
              return value && value.match(/^[0-9a-zA-Z-_]+$/);
            },
          },
        ],
        link: [
          {
            message: 'Please enter a valid URL.',
            validator: (value) => isValidUrlOrMergeTag(value),
          },
        ],
      },
      fieldErrors: {
        button_text: '',
        button_color: '',
        email: '',
        vanity: '',
        link: '',
      },
      discountMergeTags: [],
      discountInput: null,
      discountInputError: null,
      descriptionMergeTags: [],
      redirectMergeTags: [],
      discountCodeValue: null,
    };
  },
  created() {
    if (this.activeVendor === 'mindbody') {
      this.fetchPricingOptions();
      this.fetchContracts();
      this.fetchStaffes();
    }

    if (this.activeVendor === 'marianatek') {
      this.fetchProducts('credits', true);
      this.fetchProducts('memberships', true);
      this.fetchProducts('products', true);
      this.fetchGateways();
      this.fetchDiscounts();
    }

    if (this.checkoutflow.settings) {
      this.settings = { ...this.settings, ...this.checkoutflow.settings };
    }

    if (this.settings.salesRep) {
      this.settings.assignStaff = true;
    }

    this.fetchDiscountMergeTags();
    this.fetchDescriptionMergeTags();
    this.fetchRedirectMergeTags();
    this.resolvedDescription = this.processDescriptionMergeTags(
      this.settings.description
    );

    if (
      this.activeVendor === 'marianatek' &&
      this.settings.product &&
      this.settings.product.id &&
      this.$store.getters.featureFlags.includeTaxInLandingPages &&
      !this.settings.tax_rate
    ) {
      this.fetchTaxRateForProduct(this.settings.product);
    }
  },
  watch: {
    // eslint-disable-next-line
    'settings.displayInclusiveTax': function (newVal) {
      if (this.activeVendor === 'mindbody') {
        if (newVal === true) {
          this.settings.contract.price = this.settings.contract.full_price;
        } else {
          this.settings.contract.price = this.settings.contracts.filter(
            (c) => c.id === this.settings.contract.id
          )[0].price;
        }
      }
    },
    // eslint-disable-next-line
    'settings.pricing_option': function (newVal) {
      if (newVal) {
        if (this.settings.name === '') {
          this.settings.name = this.settings.pricing_option.name;
        }

        // eslint-disable-next-line
        if (
          newVal.hasOwnProperty('default_price') &&
          newVal.price !== newVal.default_price
        ) {
          this.showPriceDifferentAlert = true;
        } else {
          this.showPriceDifferentAlert = false;
        }
      }
    },
    // eslint-disable-next-line
    'settings.contract': function (newVal, oldVal) {
      this.showPriceDifferentAlert = false;
      if (newVal) {
        if (this.settings.name === '') {
          this.settings.name = this.settings.contract.name;
        }
      }
    },
    // eslint-disable-next-line
    'settings.product': function (newVal, oldVal) {
      this.showPriceDifferentAlert = false;
      if (newVal) {
        if (this.settings.name === '') {
          this.settings.name = this.settings.product.name;
          this.settings.description = this.settings.product.description;
        }
        if (
          this.activeVendor === 'marianatek' &&
          this.$store.getters.featureFlags.includeTaxInLandingPages
        ) {
          this.fetchTaxRateForProduct(newVal);
        }
      }
    },
    // eslint-disable-next-line
    'settings.saleType': function (newVal, oldVal) {
      if (newVal === 'contract') {
        this.settings.pricing_option = null;
        this.settings.isDiscounted = false;
        this.settings.discount = null;
      }

      if (newVal === 'pricing_option') {
        this.settings.contract = null;
      }

      if (
        oldVal &&
        ['credit', 'membership', 'product'].includes(oldVal) &&
        ['credit', 'membership', 'product'].includes(newVal) &&
        oldVal !== newVal
      ) {
        this.settings.product = null;
      }
    },
    // eslint-disable-next-line
    'settings.isDiscounted': function (newVal) {
      if (newVal === false) {
        this.settings.discount = null;
        this.settings.displayPrice = null;
        this.settings.discount_code = null;
        this.discountCodeValue = null;
        this.discountInput = null;
        this.settings.discountMergeTag = null;
        this.discountInputError = null;
      }

      if (newVal === true && this.discountCodeValue) {
        this.settings.displayPrice = this.discountCodeValue;
      }
    },
    'settings.shared_gateway_id': function (newVal) {
      if (this.activeVendor === 'marianatek') {
        this.paymentGatewayCheck = newVal > 0;
      }
    },
    // eslint-disable-next-line
    'settings.discount_code': function (newVal) {
      /**
       * displayPrice is the amount that will be subtracted from
       * the product price (it's the display discount)
       *
       * discount_code is the voucher object pulled from MT, and it looks like this:
       *    {code: "GUMBALL", id: 298, name: "$1 Off", value: "1.00", value_type: "fixed_value"}
       */
      if (newVal) {
        const discount = this.settings.discounts.find(
          (discount) => discount.code === this.settings.discount_code
        );
        const value_type = discount.value_type;
        const value = discount.value;

        if (value_type === 'percentage') {
          const basePrice = this.settings.product?.price;
          this.settings.displayPrice = (basePrice * value) / 100;
        } else if (value_type === 'fixed_value') {
          this.settings.displayPrice = value;
        }

        this.settings.discountMergeTag = null;
        this.discountCodeValue = this.settings.displayPrice;
        this.discountInput = this.settings.displayPrice;
      }
    },
    'settings.description': function (newVal) {
      this.resolvedDescription = this.processDescriptionMergeTags(newVal);
    },
    'settings.link': function (newVal) {
      this.validateRedirectUrl(newVal, this.redirectMergeTags);
    },
    redirectMergeTags: function () {
      this.validateRedirectUrl(this.settings.link, this.redirectMergeTags);
    },
  },
  computed: {
    validAppearanceForm() {
      for (const key of ['button_text', 'button_color', 'email']) {
        const rules = this.rules[key];
        const value = this.settings[key];
        const hasError = rules.some((rule) => !rule.validator(value));
        if (hasError) {
          return false;
        }
      }
      return true;
    },
    customerTypeChoices() {
      const choices = [];
      if (!this.isBarre3Account) {
        choices.push({ label: 'New Customers', value: 'new' });
      }
      choices.push({ label: 'Existing Customers', value: 'existing' });
      return choices;
    },
    mtSaleTypeChoices() {
      const choices = [
        { label: 'Credit', value: 'credit' },
        { label: 'Membership', value: 'membership' },
      ];
      if (
        !this.$store.getters.featureFlags.hideOtherProducts ||
        this.settings.saleType === 'product'
      ) {
        choices.push({ label: 'Other Products', value: 'product' });
      }
      return choices;
    },
    pricingChoices() {
      return this.settings.pricing_options.map(this.choiceMapper);
    },
    contractChoices() {
      return this.settings.contracts.map(this.choiceMapper);
    },
    discountChoices() {
      return this.settings.discounts.map((item) => ({
        label: `${item.name} -- ${item.code}`,
        value: item.code,
      }));
    },
    staffChoices() {
      return this.settings.staffes.map((item) => ({
        label: `${item.name} -- ID: ${item.id}`,
        value: item.id,
      }));
    },
    isBarre3Account() {
      const account = this.$store.state.user.current_account;
      return account?.id === 6336 || account?.family?.account_id === 6336;
    },
    parsedDisplayPrice() {
      const value = parseFloat(this.settings.displayPrice);
      return value > 0;
    },
    price() {
      if (
        !this.settings.pricing_option &&
        !this.settings.contract &&
        !this.settings.product
      ) {
        return null;
      }

      if (this.settings.product) {
        const basePrice = parseFloat(this.settings.product.price);
        const productPrice = this.getProductPriceWithTax(basePrice);
        return Number(productPrice).toLocaleString(undefined, {
          style: 'currency',
          currency: this.$store.state.user.current_account.currency,
        });
      }

      if (this.settings.contract) {
        return Number(this.settings.contract.price).toLocaleString(undefined, {
          style: 'currency',
          currency: this.$store.state.user.current_account.currency,
        });
      }

      return Number(this.settings.pricing_option.price).toLocaleString(
        undefined,
        {
          style: 'currency',
          currency: this.$store.state.user.current_account.currency,
        }
      );
    },
    priceWithDiscount() {
      if (this.settings.saleType === 'contract') {
        return this.price;
      }

      if (this.settings.product && this.settings.product.price != null) {
        const productPrice = parseFloat(this.settings.product.price);

        const selectedMergeTag = this.discountMergeTags.find(
          (tag) => tag.identifier === this.settings.discountMergeTag
        );

        if (selectedMergeTag) {
          const parsedMergeTagValue = parseFloat(selectedMergeTag.value);
          const parsedDisplayPrice =
            this.settings.displayPrice !== null
              ? parseFloat(this.settings.displayPrice)
              : NaN;
          const displayPrice = Number.isFinite(parsedDisplayPrice)
            ? parsedDisplayPrice
            : NaN;
          const discount = Number.isFinite(parsedMergeTagValue)
            ? parsedMergeTagValue
            : displayPrice;

          const finalPrice = this.getProductPriceWithTax(
            productPrice - discount
          );
          if (Number.isFinite(discount) && Number.isFinite(productPrice)) {
            return Number(finalPrice).toLocaleString(undefined, {
              style: 'currency',
              currency: this.$store.state.user.current_account.currency,
            });
          }
        }

        if (!this.settings.displayPrice) {
          const finalPrice = this.getProductPriceWithTax(
            productPrice - (this.settings.discount || 0)
          );
          return Number(finalPrice).toLocaleString(undefined, {
            style: 'currency',
            currency: this.$store.state.user.current_account.currency,
          });
        }

        if (this.settings.displayPrice) {
          const finalPrice = this.getProductPriceWithTax(
            productPrice - this.settings.displayPrice
          );
          return Number(finalPrice).toLocaleString(undefined, {
            style: 'currency',
            currency: this.$store.state.user.current_account.currency,
          });
        }
      }

      if (!this.settings.pricing_option) {
        return null;
      }

      return Number(
        this.getProductPriceWithTax(
          this.settings.pricing_option.price - (this.settings.discount || 0)
        )
      ).toLocaleString(undefined, {
        style: 'currency',
        currency: this.$store.state.user.current_account.currency,
      });
    },
    isViewOnly() {
      return this.checkoutflow.access === 'READ_ONLY' ? true : false;
    },
  },
  methods: {
    validateField(value, field) {
      const rules = this.rules[field];
      const failedRule = rules.find((rule) => !rule.validator(value));
      this.fieldErrors[field] = failedRule ? failedRule.message : '';
    },
    choiceMapper(item) {
      return {
        label: `${item.name} -- ${this.$filters.prettyCurrency(item.price)} -- ID: ${item.id}`,
        value: item,
      };
    },
    isNumeric(val) {
      if (val === null || val === undefined || val === '') return false;
      const strVal = String(val).trim();

      if (strVal === '') return false;

      if (!/^-?\d*\.?\d+$/.test(strVal)) {
        return false;
      }

      const n = parseFloat(strVal);
      return Number.isFinite(n) && n >= 0;
    },
    isValidDiscountEntry(val) {
      if (val === null || val === undefined || val === '') return true;
      if (this.isNumeric(val)) return true;
      return this.discountMergeTags.some(
        (t) => t.identifier === String(val).trim()
      );
    },
    onDiscountChange(val) {
      if (!this.isValidDiscountEntry(val)) {
        this.discountInputError =
          'Enter a number >= 0 or select a valid merge tag.';
        return;
      } else {
        this.discountInputError = null;
      }

      if (this.isNumeric(val)) {
        const numericValue = parseFloat(val);
        const productPrice = parseFloat(this.settings.product?.price || 0);

        if (numericValue > productPrice) {
          this.discountInputError =
            'Discount cannot be greater than the price.';
          return;
        }

        this.discountInputError = null;
        this.settings.displayPrice = String(val).trim();
        this.settings.discountMergeTag = null;
      } else {
        const tagIdentifier = String(val).trim();
        const selectedMergeTag = this.discountMergeTags.find(
          (tag) => tag.identifier === tagIdentifier
        );

        if (selectedMergeTag) {
          // Validate merge tag value against product price
          const mergeTagValue = parseFloat(selectedMergeTag.value);
          const productPrice = parseFloat(this.settings.product?.price || 0);

          if (
            Number.isFinite(mergeTagValue) &&
            Number.isFinite(productPrice) &&
            mergeTagValue > productPrice
          ) {
            this.discountInputError =
              'Merge tag discount value cannot be greater than the price.';
            return;
          }
        }

        this.settings.discountMergeTag = String(val).trim();
        this.settings.displayPrice = this.settings.isDiscounted
          ? this.discountCodeValue
          : null;
        this.discountInputError = null;
      }
    },
    onDiscountClear() {
      this.discountInput = null;
      this.settings.discountMergeTag = null;
      this.settings.displayPrice = null;
    },
    processDescriptionMergeTags(description) {
      if (!description) {
        return '';
      }

      if (description.includes('[%') && description.includes('%]')) {
        // Child account: convert [%identifier%] -> value
        let resolvedDescription = description;
        const mergeTagRegex = /\[%\s*([^%]+)\s*%\]/g;
        let match;

        while ((match = mergeTagRegex.exec(description)) !== null) {
          const tagIdentifier = match[1].trim();
          const mergeTags =
            this.$store.state.user.current_account.merge_tags.filter(
              (item) => item.identifier === tagIdentifier
            );

          if (mergeTags.length > 0) {
            const tagValue = mergeTags[0].value;
            const replacementValue = tagValue || '';
            resolvedDescription = resolvedDescription.replace(
              match[0],
              replacementValue
            );
          }
        }

        return resolvedDescription;
      }

      return description;
    },
    saveOptions() {
      if (!this.settings.customerType) {
        this.$message({
          type: 'error',
          message:
            'Please choose whether this landing page is targeted towards new or existing clients',
        });
        return;
      }

      if (!this.settings.saleType) {
        this.$message({
          type: 'error',
          message: 'Please choose what you are trying to sell',
        });
        return;
      }

      if (
        this.settings.saleType === 'pricing_option' &&
        !this.settings.pricing_option
      ) {
        this.$message({
          type: 'error',
          message: 'Please pick a Pricing Option',
        });
        return;
      }

      if (this.settings.saleType === 'contract' && !this.settings.contract) {
        this.$message({ type: 'error', message: 'Please pick a Contract' });
        return;
      }

      if (this.discountInputError) {
        this.$message({ type: 'error', message: this.discountInputError });
        return;
      }

      this.settings.optionsSaving = true;
      const payload = {
        settings: {
          displayInclusiveTax: this.settings.displayInclusiveTax,
          customerType: this.settings.customerType,
          saleType: this.settings.saleType,
          pricing_option: this.settings.pricing_option,
          contract: this.settings.contract,
          product: this.settings.product,
          shared_gateway_id: this.settings.shared_gateway_id,
          isDiscounted: this.settings.isDiscounted,
          discount: this.settings.discount,
          displayPrice: this.settings.displayPrice,
          discount_code: this.settings.discount_code,
          isCustomStartDate: this.settings.isCustomStartDate,
          isChargedImmediately: this.settings.isChargedImmediately,
          name: this.settings.name,
          description: this.settings.description,
          button_text: this.settings.button_text,
          button_color: this.settings.button_color,
          email: this.settings.email,
          phone: this.settings.phone,
          tax_rate: this.settings.tax_rate,
          discountMergeTag: this.settings.discountMergeTag,
        },
      };

      if (this.settings.assignStaff) {
        payload.settings.salesRep = this.settings.salesRep;
      }

      api
        .updateCheckoutFlow(payload, this.checkoutflow.id)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.settings.optionsSaving = false;
          EventBus.$emit('checkoutflow.refresh');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          this.settings.optionsSaving = false;
        });
    },
    saveAppearance() {
      if (this.discountInputError) {
        this.$message({ type: 'error', message: this.discountInputError });
        return;
      }

      this.settings.appearanceSaving = true;
      const payload = {
        settings: {
          name: this.settings.name,
          description: this.settings.description,
          button_text: this.settings.button_text,
          button_color: this.settings.button_color,
          displayPrice: this.settings.displayPrice,
          email: this.settings.email,
          phone: this.settings.phone,
          discountMergeTag: this.settings.discountMergeTag,
        },
      };

      api
        .updateCheckoutFlow(payload, this.checkoutflow.id)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.settings.appearanceSaving = false;
          EventBus.$emit('checkoutflow.refresh');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          this.settings.appearanceSaving = false;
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
    async fetchProducts(type, reset = false, searchQuery = null) {
      const pagination = this.productPagination[type];

      const search =
        searchQuery !== null ? searchQuery : pagination.searchQuery;

      if (search && search !== pagination.searchQuery) {
        reset = true;
      }

      if (pagination.loading || (!pagination.hasMore && !reset && !search)) {
        return;
      }

      if (reset) {
        pagination.offset = 0;
        pagination.hasMore = true;
        this.settings[type] = [];
        if (searchQuery !== null) {
          pagination.searchQuery = search;
        }
      }

      pagination.loading = true;

      try {
        const response = await api.MTChildProducts(
          type,
          pagination.limit,
          pagination.offset,
          search || null
        );

        const newItems = response[type] || [];

        if (reset) {
          this.settings[type] = newItems;
        } else {
          this.settings[type] = [...this.settings[type], ...newItems];
        }

        pagination.hasMore = newItems.length === pagination.limit;
        pagination.offset += newItems.length;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        pagination.loading = false;
      }
    },
    handleRemoteSearch(query, type) {
      if (this.searchDebounceTimers[type]) {
        clearTimeout(this.searchDebounceTimers[type]);
      }

      const searchQuery = query ? query.trim() : '';
      const pagination = this.productPagination[type];

      if (!searchQuery && pagination.searchQuery) {
        pagination.searchQuery = '';
        pagination.offset = 0;
        pagination.hasMore = true;
        this.fetchProducts(type, true, '');
        return;
      }

      this.searchDebounceTimers[type] = setTimeout(() => {
        if (searchQuery !== pagination.searchQuery) {
          this.fetchProducts(type, true, searchQuery);
        }
      }, 300);
    },
    handleDropdownVisibleChange(visible, type) {
      if (visible) {
        const pagination = this.productPagination[type];
        if (this.settings[type].length === 0 && !pagination.searchQuery) {
          this.fetchProducts(type, true);
        }
        if (this.settings.product && this.settings.product.id) {
          this.fetchTaxRateForProduct(this.settings.product);
        }
      }
    },
    handleScrollToBottom(type) {
      const pagination = this.productPagination[type];
      if (pagination.hasMore && !pagination.loading) {
        this.fetchProducts(type);
      }
    },
    fetchProductsOld(type) {
      api
        .MTChildProducts(type)
        .then((response) => {
          this.settings[type] = response[type] || [];
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchGateways() {
      api
        .MTGateways()
        .then((response) => {
          this.settings.gateways = response.gateways;
          const default_gateway = response.gateways[0];
          this.settings.shared_gateway_id = default_gateway?.id;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchDiscounts() {
      api
        .MTDiscounts('code')
        .then((response) => {
          this.settings.discounts = response.discounts;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchStaffes() {
      api
        .getStaffes()
        .then((response) => {
          this.settings.staffes = response.staffes;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    async fetchDiscountMergeTags() {
      try {
        const response = await api.getDiscountMergeTags();
        this.discountMergeTags = response.merge_tags || [];

        if (this.settings.discountMergeTag) {
          const exists = this.discountMergeTags.find(
            (tag) => tag.identifier === this.settings.discountMergeTag
          );
          this.discountInput = exists ? this.settings.discountMergeTag : null;
          return;
        }

        if (
          this.settings.displayPrice !== null &&
          this.settings.displayPrice !== ''
        ) {
          this.discountInput = String(this.settings.displayPrice);
        } else {
          this.discountInput = null;
        }
      } catch {
        this.discountMergeTags = [];
      }
    },
    async fetchDescriptionMergeTags() {
      try {
        const mergeTags =
          this.$store.state.user.current_account.merge_tags || [];
        this.descriptionMergeTags = mergeTags;
      } catch {
        this.descriptionMergeTags = [];
      }
    },
    fetchRedirectMergeTags() {
      this.redirectMergeTags =
        this.$store.state.user?.current_account?.merge_tags ?? [];
      this.validateRedirectUrl(this.settings.link, this.redirectMergeTags);
    },
    onDescriptionInput(val) {
      this.settings.description = val;
    },
    onDescriptionChange(val) {
      this.settings.description = val;
    },
    onDescriptionClear() {
      this.settings.description = '';
    },
    getProductPriceWithTax(price) {
      if (price == null || isNaN(price)) {
        return null;
      }

      const basePrice = parseFloat(price);

      if (
        this.activeVendor === 'marianatek' &&
        this.settings.displayInclusiveTax &&
        this.settings.tax_rate != null
      ) {
        const minApplicable =
          this.settings.min_applicable_price != null
            ? parseFloat(this.settings.min_applicable_price)
            : null;
        if (minApplicable == null || basePrice >= minApplicable) {
          return basePrice + basePrice * this.settings.tax_rate;
        }
      }

      return basePrice;
    },
    fetchTaxRateForProduct(product) {
      if (
        !product?.id ||
        this.activeVendor !== 'marianatek' ||
        !this.$store.getters.featureFlags.includeTaxInLandingPages
      ) {
        return;
      }

      const productId = product.id;

      api
        .getMarianatekProductTaxRate(productId)
        .then((response) => {
          const taxRateRaw = response?.percentage;
          const minApplicable = response?.min_applicable ?? null;

          let taxRate = null;
          if (taxRateRaw != null) {
            const taxRateNum = parseFloat(taxRateRaw);
            if (!isNaN(taxRateNum)) {
              taxRate = taxRateNum / 100;
            }
          }

          this.settings.tax_rate = taxRate;
          this.settings.min_applicable_price = minApplicable;
        })
        .catch((err) => {
          this.$message({
            type: 'error',
            message: err,
            caption: 'Failed to fetch tax rate',
          });
        });
    },
  },
  beforeUnmount() {
    if (this.searchDebounceTimers) {
      Object.keys(this.searchDebounceTimers).forEach((type) => {
        if (this.searchDebounceTimers[type]) {
          clearTimeout(this.searchDebounceTimers[type]);
        }
      });
    }
  },
};
</script>
<style lang="scss">
.hq-select-popper {
  z-index: 5 !important;
}
</style>
<style lang="scss" scoped>
.bb-card + .bb-card {
  margin-top: 1.875rem;
}

.v2__heading {
  margin-bottom: 1rem;
}

.section {
  margin-bottom: 2rem;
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
  padding-left: 3.25rem;
  padding-right: 3.25rem;
  background-color: #f3f7f9;
  margin-right: -20px;
  margin-top: -20px;
  margin-bottom: -20px;
  height: 100vh;
}

.include-tax {
  font-size: 10px;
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

.toggle-container {
  margin-top: 2rem;
  display: flex;
  flex-direction: column;
  margin-bottom: 1rem;
}

.discount-input {
  ::v-deep input {
    width: 100%;
    max-width: 100%;
    min-width: 100%;
  }
}

.tax-hint {
  margin-bottom: 0.75rem;
}

.knowledge-base-link {
  color: #6923f4;
  text-decoration: underline;
}

.knowledge-base-link:hover {
  color: #5b21b6;
}

::v-deep .custom-alert__title {
  font-weight: 300;
}

.no-errors {
  ::v-deep(.xpl-input-wrapper) {
    border-color: var(--xpl-color-gray-400);
  }
}

.infinite-scroll-loading {
  padding: 10px;
  text-align: center;
  color: var(--xpl-color-gray-600);
  font-size: 0.875rem;
}
</style>
