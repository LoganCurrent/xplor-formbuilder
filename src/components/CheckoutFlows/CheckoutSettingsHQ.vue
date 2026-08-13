<template>
  <div>
    <BbCard class="bb-card" v-loading="settings.optionsSaving">
      <div class="display-small" style="margin-bottom: 2rem">
        Landing Page Options
      </div>
      <div class="section">
        <div class="v2__heading">Is this for new or existing customers?</div>
        <ApolloChoicelist
          v-model="settings.customerType"
          name="customer_type"
          :choices="[
            { label: 'New Customers', value: 'new' },
            { label: 'Existing Customers', value: 'existing' },
          ]"
        />
      </div>

      <div class="section">
        <div class="v2__heading">What are you selling?</div>
        <div>
          <ApolloChoicelist
            v-model="settings.saleType"
            name="sale_type"
            :choices="[
              { label: 'Credit', value: 'credit' },
              { label: 'Membership', value: 'membership' },
            ]"
          />

          <div class="options" v-if="settings.saleType">
            <BBForm
              v-if="settings.saleType === 'credit'"
              :key="settings.product_mapping?.id"
            >
              <label>Select the Credit</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="settings.product_mapping"
                  filterable
                  placeholder="Credit"
                  value-key="id"
                  popper-class="hq-select-popper"
                  style="width: 100%"
                  :choices="creditChoices"
                />
              </BBFormItem>
            </BBForm>

            <BBForm
              v-if="settings.saleType === 'membership'"
              :key="settings.product_mapping?.id"
            >
              <label>Select the Membership</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="settings.product_mapping"
                  filterable
                  placeholder="Membership"
                  value-key="id"
                  popper-class="hq-select-popper"
                  style="width: 100%"
                  :choices="membershipChoices"
                />
              </BBFormItem>
            </BBForm>
          </div>
        </div>
      </div>

      <div
        class="section"
        v-if="
          activeVendor === 'marianatek' &&
          settings.product_mapping &&
          hqPackageDiscountRolloutEnabled
        "
      >
        <div class="v2__heading">
          Do you want to add a discount to this package?
        </div>
        <div>
          <ApolloChoicelist
            v-model="settings.isDiscounted"
            name="is_discounted"
            :choices="[
              { label: 'Yes, add discount', value: true },
              { label: 'No, keep full price', value: false },
            ]"
          />
        </div>
        <div class="options" v-if="settings.isDiscounted">
          <BBForm @submit.prevent>
            <BBFormItem>
              <label>Add Discount Code</label>
              <ApolloSelect
                v-model="settings.discount_code"
                filterable
                placeholder="Discount"
                popper-class="hq-select-popper"
                style="width: 100%"
                data-test-mt-discount
                :choices="discountChoices"
              />
            </BBFormItem>
          </BBForm>
        </div>
      </div>

      <div
        class="toggle-container"
        v-if="
          activeVendor === 'marianatek' &&
          this.$store.getters.featureFlags.includeTaxInLandingPages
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
        :disabled="disableSave || checkoutflow.deleted_at"
      >
        Save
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
              />
              <div class="display-caption subdued">Optional</div>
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
                placeholder="Display Discount"
                :error="discountInputError"
                min="0"
                :disabled="hqPackageDiscountRolloutEnabled"
                description="Type [% to insert a merge tag or type a numeric discount. This is for display purposes only."
                label="Add a Display Discount"
                @clear="onDiscountClear"
              />
            </BBFormItem>
            <BBFormItem>
              <label>Button Text</label>
              <ApolloInput
                type="text"
                v-model="settings.button_text"
                placeholder="Button Text"
                @change="($event) => validateField($event, 'button_text')"
                :error="fieldErrors.button_text"
              />
            </BBFormItem>
            <BBFormItem prop="button_color">
              <label>Button Color</label>
              <div>
                <ApolloInputColor
                  size="medium"
                  v-model="settings.button_color"
                  @change="($event) => validateField($event, 'button_color')"
                  :error="fieldErrors.button_color"
                />
              </div>
            </BBFormItem>
            <BBFormItem prop="phone">
              <label>Help Phone Number</label>
              <ApolloInput
                type="text"
                v-model="settings.phone"
                placeholder="Phone Number"
              />
            </BBFormItem>
            <BBFormItem prop="email">
              <label>Help Email Address</label>
              <ApolloInput
                type="email"
                v-model="settings.email"
                placeholder="Email Address"
                @change="($event) => validateField($event, 'email')"
                :error="fieldErrors.email"
              />
            </BBFormItem>
          </BBForm>
        </div>
        <div class="bb-col" style="width: 50%; margin-left: 4.17%">
          <div class="preview" v-if="settings.product_mapping">
            <BbCard class="bb-card" :body-style="{ 'padding-bottom': 0 }">
              <div>
                <div
                  class="pricing"
                  v-if="!settings.name && settings.product_mapping.name"
                >
                  {{ settings.product_mapping.name }}
                </div>
                <div v-else class="name">{{ settings.name }}</div>
                <div
                  v-if="$store.getters.featureFlags.mergeTagsInLandingPage"
                  class="description"
                >
                  {{ resolvedDescription }}
                </div>
                <div v-else class="description">{{ settings.description }}</div>
                <div class="pricing">
                  <div class="flex-group">
                    <div class="placeholder-price flex-group">
                      <span>XXX</span>
                      <ApolloTooltip
                        position="bottom-middle"
                        text="Price varies by location and is not displayed in preview"
                      >
                        <ApolloIcon icon="question" :size="16" />
                      </ApolloTooltip>
                    </div>
                    <div
                      v-if="
                        settings.discount ||
                        parsedDisplayPrice ||
                        settings.discountMergeTag
                      "
                    >
                      <span class="old">{{ price }}</span
                      >{{ displayPriceWithMergeTags }}
                    </div>
                  </div>
                  <div
                    v-if="
                      activeVendor === 'marianatek' &&
                      this.$store.getters.featureFlags.includeTaxInLandingPages
                    "
                    class="text-muted include-tax"
                  >
                    <span v-if="settings.displayInclusiveTax"
                      >Price includes tax</span
                    >
                    <span v-else>Price does not include tax </span>
                  </div>
                </div>
              </div>

              <button
                class="custom-button"
                :style="
                  ' background-color: ' +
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
        :disabled="checkoutflow.deleted_at || !validAppearanceForm"
        >Save</ApolloButton
      >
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
            data-test-redirect-rdo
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
                data-test-redirect-url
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
              />
            </BBFormItem>
          </BBForm>
        </div>
      </div>

      <ApolloButton
        variant="primary"
        @click.stop="saveVanity"
        :disabled="
          fieldErrors.link || redirectUrlError || checkoutflow.deleted_at
        "
        >Save</ApolloButton
      >
    </BbCard>
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import ApolloNumberOrMergeTagInput from '@/components/lib/ApolloNumberOrMergeTagInput.vue';
import redirectUrlValidation from '@/mixins/redirectUrlValidation';
import checkoutSettingsMixin from '@/mixins/checkoutSettingsMixin';
import { isValidUrlOrMergeTag } from '@/utils/urlValidation';
import ApolloIcon from '../lib/ApolloIcon.vue';

export default {
  mixins: [redirectUrlValidation, checkoutSettingsMixin],
  props: ['checkoutflow'],
  components: {
    ApolloNumberOrMergeTagInput,
    ApolloIcon,
  },
  data() {
    return {
      activeVendor: this.$store.state.user.current_account.active_vendors[0],

      refreshLoading: false,
      paymentGatewayCheck:
        this.$store.state.user.current_account.active_vendors[0] !==
        'marianatek',

      resolvedDescription: '',
      settings: {
        vanitySaving: false,
        optionsSaving: false,
        appearanceSaving: false,
        customerType: 'existing',
        saleType: null,
        product_mapping: null,
        shared_gateway_id: null,
        credits: [],
        memberships: [],
        gateways: [],
        discounts: [],
        discount_code: null,
        isDiscounted: false,
        discountType: 'existing',
        discount: null,
        name: '',
        description: '',
        displayPrice: null,
        discountMergeTag: null,
        button_text: 'Buy now',
        button_color: 'var(--xpl-color-secondary-lm)',
        email: this.$store.state.user.email,
        phone: '',
        displayInclusiveTax: false,
        vanity: '',
        redirect: false,
        link: null,
        success: 'Thank you for your purchase!',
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
      discountInput: null,
      discountMergeTags: [],
      discountInputError: null,
      descriptionMergeTags: [],
      redirectMergeTags: [],
    };
  },
  created() {
    if (this.checkoutflow.settings) {
      this.settings = { ...this.settings, ...this.checkoutflow.settings };
    }

    if (this.hqPackageDiscountRolloutEnabled) {
      this.normalizeHqDiscountState();
    }

    if (this.settings.discountMergeTag) {
      this.discountInput = this.settings.discountMergeTag;
    } else if (
      this.settings.displayPrice !== null &&
      this.settings.displayPrice !== ''
    ) {
      this.discountInput = String(this.settings.displayPrice);
    } else {
      this.discountInput = null;
    }

    this.fetchCreditsAndMappings();
    this.getMergeTags();

    this.fetchDiscountMergeTags();
    this.fetchDescriptionMergeTags();
    this.fetchRedirectMergeTags();
    this.resolvedDescription = this.processDescriptionMergeTags(
      this.settings.description
    );

    if (
      this.activeVendor === 'marianatek' &&
      this.hqPackageDiscountRolloutEnabled
    ) {
      this.fetchDiscounts();
    }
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
    creditChoices() {
      return this.settings.credits.map((item, index) =>
        this.normalizeChoiceItem(item, index, 'Credit')
      );
    },
    membershipChoices() {
      return this.settings.memberships.map((item, index) =>
        this.normalizeChoiceItem(item, index, 'Membership')
      );
    },
    /** Numeric base price from product mapping (used by preview strikethrough and discounted display). */
    originalPrice() {
      const parsed = parseFloat(this.settings.product_mapping?.price || 0);
      return Number.isFinite(parsed) ? parsed : 0;
    },
    /** Strikethrough “original” price in preview (before display discount / merge tag). */
    price() {
      return this.originalPrice.toLocaleString(undefined, {
        style: 'currency',
        currency: this.$store.state.user.current_account.currency,
      });
    },
    disableSave() {
      const {
        product_mapping,
        customerType,
        saleType,
        isDiscounted,
        discount_code,
      } = this.settings;

      if (!product_mapping || !customerType || !saleType) return true;
      if (isDiscounted && !discount_code?.trim()) return true;
      if (this.discountInputError) {
        return true;
      }

      return false;
    },
    displayPriceWithMergeTags() {
      if (this.isNumeric(this.discountInput)) {
        const numericValue = parseFloat(this.discountInput);
        return Number(this.originalPrice - numericValue).toLocaleString(
          undefined,
          {
            style: 'currency',
            currency: this.$store.state.user.current_account.currency,
          }
        );
      }

      const tagIdentifier = String(this.settings.discountMergeTag || '').trim();
      const selectedMergeTag = this.discountMergeTags.find(
        (tag) => tag.identifier === tagIdentifier
      );
      const discountParsed = selectedMergeTag
        ? parseFloat(selectedMergeTag.value)
        : NaN;
      const discount = Number.isFinite(discountParsed) ? discountParsed : 0;
      return Number(this.originalPrice - discount).toLocaleString(undefined, {
        style: 'currency',
        currency: this.$store.state.user.current_account.currency,
      });
    },
    parsedDisplayPrice() {
      const value = parseFloat(this.settings.displayPrice);
      return value > 0;
    },
    /** ConfigCat: HQ package discount persistence + display vs voucher exclusivity */
    hqPackageDiscountRolloutEnabled() {
      const v =
        this.$store.getters.featureFlags?.hqLandingPagePackageDiscountRollout;
      return v === true || v === 'true';
    },
    discountChoices() {
      return (this.settings.discounts ?? []).map((item) => ({
        label: `${item.name} -- ${item.code}`,
        value: item.code,
      }));
    },
  },
  watch: {
    // eslint-disable-next-line
    'settings.saleType': function (newVal, oldVal) {
      if (oldVal && newVal && newVal !== oldVal) {
        this.settings.product_mapping = null;
      }
    },
    // eslint-disable-next-line
    'settings.isDiscounted': function (newVal) {
      if (newVal === false) {
        this.settings.discount = null;
        this.settings.discount_code = null;
        this.settings.displayPrice = null;
        this.settings.discountMergeTag = null;
        this.discountInput = null;
      }
    },
    'settings.discount_code': function (newVal) {
      if (!this.hqPackageDiscountRolloutEnabled) return;
      const trimmed = newVal != null ? String(newVal).trim() : '';
      if (trimmed) {
        this.clearDisplayDiscountFields();
      }
    },
    'settings.shared_gateway_id': function (newVal) {
      if (this.activeVendor === 'marianatek') {
        this.paymentGatewayCheck = newVal > 0;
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

  methods: {
    normalizeChoiceItem(item, index, fallbackType) {
      const normalized =
        item !== null && typeof item === 'object'
          ? item
          : { id: item, name: String(item) };
      const label =
        normalized.name != null && String(normalized.name).trim() !== ''
          ? String(normalized.name)
          : normalized.id != null
            ? String(normalized.id)
            : `${fallbackType} ${index + 1}`;
      return { label, value: normalized };
    },
    validateField(value, field) {
      const rules = this.rules[field];
      const failedRule = rules.find((rule) => !rule.validator(value));
      this.fieldErrors[field] = failedRule ? failedRule.message : '';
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
    getMergeTags() {
      const mergeTags = this.$store.state.user.current_account.merge_tags;
      return mergeTags;
    },
    processDescriptionMergeTags(description) {
      if (!description) {
        return '';
      }

      if (description.includes('[%') && description.includes('%]')) {
        // HQ account: convert [%identifier%] -> {{ label }}
        let convertedDescription = description;
        const bbMergeTagRegex = /\[%\s*([^%]+)\s*%\]/g;
        let match;

        while ((match = bbMergeTagRegex.exec(description)) !== null) {
          const tagIdentifier = match[1].trim();
          const mergeTag =
            this.$store.state.user.current_account.merge_tags.find(
              (item) => item.identifier === tagIdentifier
            );

          if (mergeTag) {
            convertedDescription = convertedDescription.replace(
              match[0],
              `{{ ${mergeTag.label || mergeTag.identifier} }}`
            );
          }
        }

        return convertedDescription;
      }

      return description;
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
      if (this.hqPackageDiscountRolloutEnabled) return;
      if (!this.isValidDiscountEntry(val)) {
        this.discountInputError =
          'Enter a number >= 0 or select a valid merge tag.';
        return;
      } else {
        this.discountInputError = null;
      }

      if (this.isNumeric(val)) {
        this.discountInputError = null;
        this.settings.displayPrice = String(val).trim();
        this.settings.discountMergeTag = null;
      } else {
        this.settings.discountMergeTag = String(val).trim();
        this.settings.displayPrice = null;
        this.discountInputError = null;
      }
    },
    onDiscountClear() {
      if (this.hqPackageDiscountRolloutEnabled) return;
      this.discountInput = null;
      this.discountInputError = null;
      this.settings.displayPrice = null;
      this.settings.discountMergeTag = null;
    },
    clearDisplayDiscountFields() {
      if (!this.hqPackageDiscountRolloutEnabled) return;
      this.discountInput = null;
      this.discountInputError = null;
      this.settings.displayPrice = null;
      this.settings.discountMergeTag = null;
    },
    normalizeHqDiscountState() {
      if (!this.hqPackageDiscountRolloutEnabled) return;
      const raw = this.settings.isDiscounted;
      let asBool =
        raw === true ||
        raw === 1 ||
        raw === '1' ||
        String(raw).toLowerCase() === 'true';
      const code =
        this.settings.discount_code != null
          ? String(this.settings.discount_code).trim()
          : '';
      if (code) {
        asBool = true;
        this.clearDisplayDiscountFields();
      }
      this.settings.isDiscounted = asBool;
    },
    async fetchDiscountMergeTags() {
      try {
        const response = await api.getDiscountMergeTags(true);
        this.discountMergeTags = response.merge_tags || [];
        if (this.settings.discountMergeTag) {
          const exists = this.discountMergeTags.some(
            (t) => t.identifier === this.settings.discountMergeTag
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
      // Store the value as-is, including [%identifier%] format for merge tags
      this.settings.description = val;
    },
    onDescriptionChange(val) {
      // Store the value as-is, including [%identifier%] format for merge tags
      this.settings.description = val;
    },
    onDescriptionClear() {
      this.settings.description = '';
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

      this.settings.optionsSaving = true;
      const payload = {
        settings: {
          customerType: this.settings.customerType,
          saleType: this.settings.saleType,
          pricing_option: this.settings.pricing_option,
          product_mapping: this.settings.product_mapping,
          shared_gateway_id: this.settings.shared_gateway_id,
          isDiscounted: this.settings.isDiscounted,
          discount: this.settings.discount,
          displayPrice: this.settings.displayPrice,
          discount_code: this.settings.discount_code,
          name: this.settings.name,
          description: this.settings.description,
          button_text: this.settings.button_text,
          button_color: this.settings.button_color,
          email: this.settings.email,
          phone: this.settings.phone,
          displayInclusiveTax: this.settings.displayInclusiveTax,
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
          displayInclusiveTax: this.settings.displayInclusiveTax,
          discountMergeTag: this.settings.discountMergeTag,
        },
      };

      if (this.hqPackageDiscountRolloutEnabled) {
        payload.settings.isDiscounted = this.settings.isDiscounted;
        payload.settings.discount = this.settings.discount;
        payload.settings.discount_code = this.settings.discount_code;
      }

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

    handleHqSaleTypeChange(value) {
      this.settings.saleType = value;
    },
    fetchCreditsAndMappings() {
      api.getVendorDataTypes('memberships').then((response) => {
        this.settings.memberships = response.parent_data;
      });
      api.getVendorDataTypes('credits').then((response) => {
        this.settings.credits = response.parent_data;
      });
    },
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

.preview .placeholder-price {
  color: #6a6d7d;
}

.flex-group {
  display: flex;
  gap: 4px;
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

.discount-input {
  ::v-deep input {
    width: 100%;
    max-width: 100%;
    min-width: 100%;
  }
}

.include-tax {
  font-size: 10px;
  margin-bottom: 1.5rem;
}
.preview-card {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}
.toggle-container {
  margin-top: 2rem;
  display: flex;
  flex-direction: column;
  margin-bottom: 1rem;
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
.custom-button {
  cursor: pointer;
  border-radius: 9999px;
  padding: 10px 20px;
  border-width: 1px;
  border-color: transparent;
  font-size: 0.875rem;
  line-height: 1.25rem;
  font-weight: 500;
  --tw-text-opacity: 1;
  color: rgb(255 255 255);
}
.custom-button:hover {
  transition-property:
    color, background-color, border-color, text-decoration-color, fill, stroke;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 150ms;
}
.no-errors {
  ::v-deep(.xpl-input-wrapper) {
    border-color: var(--xpl-color-gray-400);
  }
}
</style>
