<template>
  <div>
    <div data-test-header class="display-medium" style="margin-bottom: 2rem">
      Form Builder
    </div>
    <div
      style="display: flex; justify-content: center; margin-bottom: 2rem"
      v-if="form.settings.sync.active"
    >
      <CustomAlert
        data-test-sync-alert
        style="max-width: 60%; width: 100%"
        title="Vendor sync is enabled"
        description="Please go to Advanced Options to choose which fields to sync."
        type="warning"
        :closable="false"
      ></CustomAlert>
    </div>
    <div
      style="display: flex; justify-content: center; margin-bottom: 2rem"
      v-if="!isUtmAvailable"
    >
      <CustomAlert
        style="
          max-width: 60%;
          width: 100%;
          color: #6a6d7d !important;
          background-color: #efe9fc;
        "
        title="UTM Fields"
        description="Your account has UTM tracking enabled for any newly created form.  This form does not have UTM fields since it was created prior to enabling the feature. To use UTM tracking, create a new form"
        type="alert"
        :show-icon="true"
        :closable="false"
      ></CustomAlert>
    </div>

    <div class="container">
      <div
        data-test-standard-question-header
        class="display-small"
        style="margin-bottom: 0.875rem"
      >
        Standard Questions
      </div>
      <BbCard
        data-test-standard-question-field-container
        class="field bb-card"
        :key="field.index"
        v-for="field in nonAddressStandardFields"
      >
        <StandardField
          :data-test-standard-question-field="field.id"
          :key="field.index"
          :fieldIndex="field.index"
          :placeholder="field.label"
          :include="field.id === 'email' ? true : field.include"
          :fieldName="field.id"
          :vendorSyncSettings="form.settings.sync"
          :disabled="isDisabled"
        />
      </BbCard>
      <BbCard
        class="field bb-card"
        data-test-standard-question-address-container
      >
        <div class="address-header">
          <label data-test-address-label> Address</label>
          <ApolloToggle
            data-testid="address-include-switch"
            data-test-address-include-switch
            active-text="Include"
            :model-value="primaryAddressField"
            @input="toggleAddressInclude"
            :disabled="isDisabled"
          />
        </div>
        <BbCard
          class="f9 bb-card address"
          :style="'border: none;'"
          :shadow="'none'"
          :key="field.index"
          v-for="field in addressFields"
        >
          <StandardField
            :data-test-standard-question-field-address="field.id"
            :shadow="'none'"
            :key="field.index"
            :fieldIndex="field.index"
            :placeholder="field.label"
            :include="field.include"
            :fieldName="field.id"
            :vendorSyncSettings="form.settings.sync"
            :disabled="isDisabled"
          />
        </BbCard>
      </BbCard>
      <BbCard
        data-test-notifications-opt-in
        class="field bb-card"
        v-if="!syncActive"
      >
        <label class="optin-label" data-test-optin-label>Opt-In</label>
        <BbCard
          class="bb-card"
          data-test-standard-optin-container
          :style="'border: none;'"
          :shadow="'none'"
          :key="field.index"
          v-for="field in optinFields"
        >
          <OptInField
            :data-test-standard-question-field-optin="field.id"
            :key="field.index"
            :field="field"
            :disabled="isDisabled"
          />
        </BbCard>
      </BbCard>
      <BbCard
        class="field bb-card"
        v-if="$store.getters.enableUtmFormFieldsStatus && utmFields.length"
      >
        <label class="optin-label" data-test-optin-label>UTM</label>
        <BbCard
          class="bb-card"
          data-test-standard-optin-container
          :style="'border: none;'"
          :shadow="'none'"
          :key="field.index"
          v-for="field in utmFields"
        >
          <UTMField
            :data-test-standard-question-field-optin="field.id"
            :key="field.index"
            :fieldIndex="field.index"
            :placeholder="field.label"
            :include="field.include"
            :fieldName="field.id"
            :UTMCampaign="utm_settings.campaign"
            @update:utmCampaign="utm_settings.campaign = $event"
            :UTMMedium="utm_settings.medium"
            @update:utmMedium="utm_settings.medium = $event"
            :UTMSource="utm_settings.source"
            @update:utmSource="utm_settings.source = $event"
            :locked="isDisabled"
          />
        </BbCard>
      </BbCard>
      <div style="margin-top: 1rem" v-if="syncActive">
        <BbCard
          data-test-vendor-question-container
          class="field bb-card"
          v-for="field in birthdayField"
          :key="field.index"
        >
          <VendorField
            :data-test-vendor-field="field.id"
            :key="field.index"
            :fieldIndex="field.index"
            :include="field.include"
            :placeholder="field.label"
            :fieldName="field.id"
            :required="field.required"
            :disabled="isDisabled"
          />
        </BbCard>
        <BbCard
          data-test-vendor-question-container
          class="field bb-card"
          v-for="field in waiverField"
          :key="field.index"
        >
          <VendorField
            :data-test-emergency-contact-question-vendor-field="field.id"
            :key="field.index"
            :fieldIndex="field.index"
            :include="field.include"
            :placeholder="field.label"
            :fieldName="field.id"
            :required="field.required"
            :vendorSyncSettings="form.settings.sync"
            :disabled="isDisabled"
          />
        </BbCard>
        <BbCard
          data-test-vendor-question-container
          class="field bb-card"
          v-for="field in smsOptInField"
          :key="field.index"
        >
          <VendorField
            :data-test-emergency-contact-question-vendor-field="field.id"
            :key="field.index"
            :fieldIndex="field.index"
            :include="field.include"
            :placeholder="field.label"
            :fieldName="field.id"
            :required="field.required"
            :vendorSyncSettings="form.settings.sync"
            :disabled="isDisabled"
          />
        </BbCard>
        <BbCard
          data-test-vendor-question-container
          class="field bb-card"
          v-for="field in emailOptInField"
          :key="field.index"
        >
          <VendorField
            :data-test-emergency-contact-question-vendor-field="field.id"
            :key="field.index"
            :fieldIndex="field.index"
            :include="field.include"
            :placeholder="field.label"
            :fieldName="field.id"
            :required="field.required"
            :vendorSyncSettings="form.settings.sync"
            :disabled="isDisabled"
          />
        </BbCard>
        <BbCard
          data-test-vendor-question-container
          class="field bb-card"
          v-for="field in termsAndServiceField"
          :key="field.index"
        >
          <VendorField
            :data-test-emergency-contact-question-vendor-field="field.id"
            :key="field.index"
            :fieldIndex="field.index"
            :include="field.include"
            :placeholder="field.label"
            :fieldName="field.id"
            :required="field.required"
            :vendorSyncSettings="form.settings.sync"
            :disabled="isDisabled"
          />
        </BbCard>
        <BbCard
          data-test-vendor-question-container
          class="field bb-card"
          v-for="field in mboFields"
          :key="field.index"
        >
          <VendorField
            :data-test-vendor-field="field.id"
            :key="field.index"
            :fieldIndex="field.index"
            :include="field.include"
            :placeholder="field.label"
            :fieldName="field.id"
            :required="field.required"
            :disabled="isDisabled"
          />
        </BbCard>
        <BbCard
          class="field bb-card"
          v-if="$store.getters.currentUserActiveVendor === 'mindbody'"
        >
          <label data-test-mindbody-emergency-contact-label
            >Emergency Contact</label
          >
          <BbCard
            class="bb-card"
            data-test-mindbody-emergency-contact-question-container
            :style="'border: none;'"
            :shadow="'none'"
            :key="field.index"
            v-for="field in emergencyFields"
          >
            <VendorField
              :data-test-emergency-contact-question-mindbody-vendor-field="
                field.id
              "
              :shadow="'none'"
              :key="field.index"
              :fieldIndex="field.index"
              :include="field.include"
              :placeholder="field.label"
              :fieldName="field.id"
              :required="field.required"
              :disabled="isDisabled"
            />
          </BbCard>
        </BbCard>
      </div>
      <div
        data-test-custom-question-header
        class="display-small"
        style="margin-bottom: 0.875rem; margin-top: 2rem"
      >
        Custom Questions
      </div>
      <template v-if="!addCustom && !editingField">
        <SortableList v-model="customFields">
          <div
            data-test-custom-question-container
            class="field"
            v-for="field in customFields"
            :key="field.id"
          >
            <CustomField
              :key="field.index"
              :fieldIndex="field.index"
              :type="field.type"
              :placeholder="field.label"
              :options="field.options"
              :low="field.low"
              :high="field.high"
              :required="field.required"
              :locked="isDisabled"
            />
          </div>
        </SortableList>
      </template>
      <BBForm style="margin-top: 2rem" @submit.prevent>
        <BBFormItem v-if="!addCustom">
          <ApolloButton
            data-test-add-custom-question-button
            variant="secondary"
            @click.stop="addCustom = true"
            :disabled="isDisabled"
          >
            Add a Custom Question to this Form
          </ApolloButton>
        </BBFormItem>
        <BBFormItem v-if="addCustom && !fieldType">
          <label data-test-add-custom-question-option-header
            >What kind of question would you like to add?</label
          >
          <div style="display: flex; gap: 0.5rem">
            <ApolloButton
              data-test-add-custom-question-option-dropdown-button
              size="sm"
              @click.stop="pickFieldType('dropdown')"
              variant="secondary"
              >Dropdown</ApolloButton
            >
            <ApolloButton
              data-test-add-custom-question-option-multiselect-button
              size="sm"
              variant="secondary"
              @click.stop="pickFieldType('multi')"
              >Multi Select Checkboxes</ApolloButton
            >
            <ApolloButton
              size="sm"
              variant="secondary"
              data-test-add-custom-question-option-textinput-button
              @click.stop="pickFieldType('text')"
              >Text Input</ApolloButton
            >
            <ApolloButton
              data-test-add-custom-question-option-rating-button
              size="sm"
              variant="secondary"
              @click.stop="pickFieldType('rating')"
              >Rating</ApolloButton
            >
          </div>
        </BBFormItem>
        <InputText v-if="fieldType === 'text'" :field="editingField" />
        <Dropdown v-if="fieldType === 'dropdown'" :field="editingField" />
        <Multiselect v-if="fieldType === 'multi'" :field="editingField" />
        <Rating v-if="fieldType === 'rating'" :field="editingField" />
      </BBForm>

      <BbCard class="bb-card" style="margin-top: 1rem">
        <div
          data-test-call-to-action-header
          class="display-small"
          style="margin-bottom: 1rem"
        >
          Call to Action Design
        </div>
        <BBForm style="display: block">
          <BBFormItem>
            <label data-test-call-to-action-submit-button-label
              >Button Text</label
            >
            <ApolloInput
              data-test-call-to-action-submit-button-text
              v-model="template.btn_text"
              placeholder="Submit"
              :disabled="isDisabled"
            />
          </BBFormItem>
          <BBFormItem>
            <label data-test-call-to-action-button-color-label
              >Button Color</label
            >
            <div>
              <ApolloInputColor
                data-test-call-to-action-color-picker
                v-model="template.btn_color"
                :disabled="isDisabled"
              />
            </div>
          </BBFormItem>
          <BBFormItem>
            <label>Use reCAPTCHA (anti-robot, anti-spam tool)</label><br />
            <ApolloChoicelist
              v-model="template.use_recaptcha"
              name="use_recaptcha"
              :disabled="isDisabled"
              :choices="[
                { label: 'Yes, protect this form', value: true },
                { label: 'No', value: false },
              ]"
            />
          </BBFormItem>
          <BBFormItem>
            <ApolloButton
              :disabled="isDisabled"
              data-test-call-to-action-save
              button-color-label
              variant="primary"
              @click.stop="saveCallToAction"
              >Save</ApolloButton
            >
          </BBFormItem>
        </BBForm>
      </BbCard>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import { deleteReactive } from '@/utils/vue3-upgrade';
import StandardField from './Fields/StandardField.vue';
import VendorField from './Fields/VendorField.vue';
import CustomField from './Fields/CustomField.vue';
import InputText from './Fields/CustomFields/InputText.vue';
import Dropdown from './Fields/CustomFields/Dropdown.vue';
import Multiselect from './Fields/CustomFields/Multiselect.vue';
import Rating from './Fields/CustomFields/Rating.vue';
import OptInField from './Fields/OptInField.vue';
import UTMField from './Fields/UTMField.vue';
import SortableList from '@/components/lib/SortableList.vue';
import AVAILABLE_FORM_FIELDS from '@/values/formFields';

export default {
  props: ['form'],
  components: {
    StandardField,
    VendorField,
    CustomField,
    InputText,
    Dropdown,
    Multiselect,
    Rating,
    OptInField,
    UTMField,
    SortableList,
  },
  data() {
    const recaptcha_key = process.env.VUE_APP_RECAPTCHA_EMBED_SITE_KEY;
    const recaptcha_hosted_key = process.env.VUE_APP_RECAPTCHA_HOSTED_SITE_KEY;
    return {
      syncActive: false,
      addCustom: false,
      fieldType: null,
      editingField: null,
      fields: [],
      template: {
        btn_color: '',
        btn_text: 'Submit',
        use_recaptcha: false,
        recaptcha_key: recaptcha_key,
        recaptcha_hosted_key: recaptcha_hosted_key,
      },
      isUtmAvailable: true,
      utm_settings: {
        campaign: '',
        medium: '',
        source: '',
      },
      isLocked: this.form.access === 'READ_ONLY',
    };
  },
  mounted() {
    EventBus.$on('forms.update.field', (fieldIndex, value) => {
      this.fields[fieldIndex].include = value;
      this.saveFields();
    });

    EventBus.$on('forms.update.required', (fieldIndex, value) => {
      this.fields[fieldIndex].required = value;
      this.saveFields();
    });

    EventBus.$on('field.commit', (payload) => {
      this.addCustom = false;
      this.fieldType = null;
      this.editingField = null;
      const field = {
        order: this.fields.length + 1,
        id: `custom_${Math.floor(Math.random() * 1000000) + 1}`,
        type: payload.type,
        label: payload.label,
        required: payload.required,
        include: true,
      };

      if (payload.options) {
        field.options = payload.options;
      }
      // high  is the upper limit for the rating field
      // low  is the lower limit for the rating field
      if (payload.low && payload.high) {
        field.low = payload.low;
        field.high = payload.high;
      }

      if (Object.prototype.hasOwnProperty.call(payload, 'fieldIndex')) {
        this.fields.splice(payload.fieldIndex, 1, field);
      } else {
        this.fields.push(field);
      }
      this.saveFields();
    });

    EventBus.$on('field.edit', (fieldIndex) => {
      this.addCustom = true;
      this.fieldType = this.fields[fieldIndex].type;
      this.editingField = this.fields[fieldIndex];
      this.editingField.fieldIndex = fieldIndex;
    });

    EventBus.$on('field.remove', (fieldIndex) => {
      this.addCustom = false;
      this.fieldType = null;
      this.editingField = null;
      deleteReactive(this.fields, fieldIndex);
      this.saveFields();
    });

    EventBus.$on('field.cancel', () => {
      this.addCustom = false;
      this.fieldType = null;
      this.editingField = null;
    });

    EventBus.$on('forms.update.opt_in_email', (fieldIndex, val) => {
      this.fields[fieldIndex].options[0].label = val;
      this.saveFields();
    });
    EventBus.$on('forms.update.opt_in_sms', (fieldIndex, val) => {
      this.fields[fieldIndex].options[0].label = val;
      this.saveFields();
    });
    EventBus.$on('forms.update.utm_campaign', (fieldIndex, val) => {
      this.fields[fieldIndex].options[0].url = val;
      this.saveFields();
    });
    EventBus.$on('forms.update.utm_medium', (fieldIndex, val) => {
      this.fields[fieldIndex].options[0].url = val;
      this.saveFields();
    });
    EventBus.$on('forms.update.utm_source', (fieldIndex, val) => {
      this.fields[fieldIndex].options[0].url = val;
      this.saveFields();
    });
  },
  created() {
    // Sync template before fixMissingFields finishes so the first paint (and
    // ApolloInputColor mount) see server values. Template was only applied in
    // the .then() after await saveFields(), so the color input mounted empty.
    this.syncTemplateFromForm();
    const { fields } = this.form;
    this.fixMissingFields(fields).then(() => {
      this.fields = this.fields.sort((one, two) => one.order - two.order);
      this.isUtmAvailable = this.fields.filter(
        (obj) => obj.id === 'utm_campaign'
      ).length
        ? true
        : false;
      this.syncActive = this.form.settings.sync.active;
      this.syncTemplateFromForm();
      if (this.isUtmAvailable) {
        this.utm_settings.campaign = this.fields
          .filter((obj) => obj.id === 'utm_campaign')
          .map((obj) => obj.options)[0][0].url;
        this.utm_settings.medium = this.fields
          .filter((obj) => obj.id === 'utm_medium')
          .map((obj) => obj.options)[0][0].url;
        this.utm_settings.source = this.fields
          .filter((obj) => obj.id === 'utm_source')
          .map((obj) => obj.options)[0][0].url;
      }
    });
  },
  beforeUnmount() {
    EventBus.$off('forms.update.field');
    EventBus.$off('forms.update.required');
    EventBus.$off('field.commit');
    EventBus.$off('field.edit');
    EventBus.$off('field.remove');
    EventBus.$off('field.cancel');
    EventBus.$off('forms.update.opt_in_email');
    EventBus.$off('forms.update.opt_in_sms');
    EventBus.$off('forms.update.utm_campaign');
    EventBus.$off('forms.update.utm_medium');
    EventBus.$off('forms.update.utm_source');
  },
  computed: {
    marianaVendorSyncField() {
      return (
        this.$store.getters.currentUserActiveVendor === 'marianatek' &&
        this.form.settings.sync
      );
    },
    standardFields() {
      const standardFields = this.fields;
      // We do this to maintain true index in fields array
      standardFields.forEach((f, k) => {
        standardFields[k].index = k;
      });
      return standardFields
        .filter(
          (f) =>
            [
              'email',
              'first_name',
              'last_name',
              'phone',
              'address_1',
              'address_2',
              'city',
              'state',
              'zipcode',
              'country',
            ].indexOf(f.id) > -1
        )
        .sort((one, two) => one.order - two.order);
    },
    customFields: {
      get: function () {
        const customFields = this.fields;
        // We do this to maintain true index in fields array
        customFields.forEach((f, k) => {
          customFields[k].index = k;
        });
        return customFields
          .filter((f) => f.id.indexOf('custom_') > -1)
          .sort((one, two) => one.order - two.order);
      },

      set: function (newList) {
        let minIndex = newList.reduce((prev, curr) =>
          prev.index < curr.index ? prev : curr
        ).index;
        let minOrder = newList.reduce((prev, curr) =>
          prev.order < curr.order ? prev : curr
        ).order;
        newList.forEach((item) => {
          item.index = minIndex;
          minIndex++;
          item.order = minOrder;
          minOrder++;
        });
        for (let i = 0; i < newList.length; i++) {
          this.fields[newList[i].index] = newList[i];
        }
        this.saveFields();
      },
    },
    vendorFields() {
      const vendorFields = this.fields;
      // We do this to maintain true index in fields array
      vendorFields.forEach((f, k) => {
        vendorFields[k].index = k;
      });
      const vFields = [
        'password',
        'birthday',
        'emg_email',
        'emg_name',
        'emg_phone',
        'emg_relationship',
        'referral_source',
        'home_location',
        'waiver_signed',
        'mt_opt_in_email',
        'mt_opt_in_sms',
        'mt_terms_and_service',
      ];

      return vendorFields
        .filter((f) => vFields.indexOf(f.id) > -1)
        .sort((one, two) => one.order - two.order);
    },
    emergencyFields() {
      const emergencyFields = this.fields;
      // We do this to maintain true index in fields array
      emergencyFields.forEach((f, k) => {
        emergencyFields[k].index = k;
      });
      const vFields = [
        'emg_email',
        'emg_name',
        'emg_phone',
        'emg_relationship',
      ];

      return emergencyFields
        .filter((f) => vFields.indexOf(f.id) > -1)
        .sort((one, two) => one.order - two.order);
    },
    mboFields() {
      const mboFields = this.fields;
      // We do this to maintain true index in fields array
      mboFields.forEach((f, k) => {
        mboFields[k].index = k;
      });
      const vFields = ['password', 'birthday', 'referral_source'];

      if (this.$store.getters.currentUserActiveVendor === 'mindbody') {
        return mboFields
          .filter((f) => vFields.indexOf(f.id) > -1)
          .sort((one, two) => one.order - two.order);
      }
      return [];
    },
    termsAndServiceField() {
      return this.vendorFields.filter(
        (f) => f.id === 'mt_terms_and_service' && this.marianaVendorSyncField
      );
    },
    emailOptInField() {
      return this.vendorFields.filter(
        (f) => f.id === 'mt_opt_in_email' && this.marianaVendorSyncField
      );
    },
    smsOptInField() {
      return this.vendorFields.filter(
        (f) => f.id === 'mt_opt_in_sms' && this.marianaVendorSyncField
      );
    },
    waiverField() {
      return this.vendorFields.filter(
        (f) => f.id === 'waiver_signed' && this.form.settings.sync
      );
    },
    birthdayField() {
      return this.vendorFields.filter(
        (f) => f.id === 'birthday' && this.marianaVendorSyncField
      );
    },
    // primary address field to determine whether to include other address fields as well
    primaryAddressField() {
      let isAddressIncluded = this.fields
        .filter(
          (f) =>
            [
              'address_1',
              'address_2',
              'city',
              'state',
              'zipcode',
              'country',
            ].indexOf(f.id) > -1
        )
        .filter((field) => field.include === true);
      if (isAddressIncluded && isAddressIncluded.length) {
        return true;
      }
      return false;
    },
    nonAddressStandardFields() {
      const nonStandardFields = this.fields;
      // We do this to maintain true index in fields array
      nonStandardFields.forEach((f, k) => {
        nonStandardFields[k].index = k;
      });
      return nonStandardFields
        .filter(
          (f) =>
            ['email', 'first_name', 'last_name', 'phone'].indexOf(f.id) > -1
        )
        .sort((one, two) => one.order - two.order);
    },
    addressFields() {
      const addressFields = this.fields;

      // We do this to maintain true index in fields array
      addressFields.forEach((f, k) => {
        addressFields[k].index = k;
      });
      return addressFields
        .filter(
          (f) =>
            [
              'address_1',
              'address_2',
              'city',
              'state',
              'zipcode',
              'country',
            ].indexOf(f.id) > -1
        )
        .sort((one, two) => one.order - two.order);
    },
    optinFields() {
      const optinFields = this.fields;

      // We do this to maintain true index in fields array
      optinFields.forEach((f, k) => {
        optinFields[k].index = k;
      });
      return optinFields
        .filter((f) => ['opt_in_sms', 'opt_in_email'].indexOf(f.id) > -1)
        .sort((one, two) => one.order - two.order);
    },
    utmFields() {
      const utmFields = this.fields;

      // We do this to maintain true index in fields array
      utmFields.forEach((f, k) => {
        utmFields[k].index = k;
      });
      return utmFields
        .filter(
          (f) => ['utm_campaign', 'utm_medium', 'utm_source'].indexOf(f.id) > -1
        )
        .sort((one, two) => one.order - two.order);
    },
    isDisabled() {
      return this.isLocked || Boolean(this.form.deleted_at);
    },
  },
  methods: {
    syncTemplateFromForm() {
      const t = this.form?.settings?.template;
      if (!t) return;
      this.template.btn_text = t.btn_text;
      this.template.btn_color = t.btn_color;
      this.template.use_recaptcha = t.use_recaptcha || false;
    },
    async saveCallToAction() {
      const payload = {
        settings: {
          template: this.form.settings.template,
        },
      };

      payload.settings.template.btn_color = this.template.btn_color;
      payload.settings.template.btn_text = this.template.btn_text;
      payload.settings.template.use_recaptcha = this.template.use_recaptcha;
      payload.settings.template.recaptcha_key = this.template.recaptcha_key;
      payload.settings.template.recaptcha_hosted_key =
        this.template.recaptcha_hosted_key;

      try {
        const response = await api.updateForm(this.form.id, payload);
        this.$message({ type: 'success', message: response });
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async saveFields(hideNotification) {
      const payload = {
        fields: this.fields,
      };

      try {
        const response = await api.updateForm(this.form.id, payload);
        if (!hideNotification) {
          this.$message({ type: 'success', message: response });
        }
        EventBus.$emit('form:refresh');
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    pickFieldType(type) {
      this.fieldType = type;
      this.addCustom = true;
    },
    async toggleAddressInclude(include) {
      this.addressFields.forEach((field) => {
        field.include = include;
      });
      this.saveFields();
    },
    fixFieldOrder(fields) {
      let orderModified = false;
      const fieldsToUpdate = [
        { id: 'mt_opt_in_sms', order: 1002 },
        { id: 'mt_opt_in_email', order: 1003 },
        { id: 'mt_terms_and_service', order: 1004 },
      ];

      fields.forEach((field) => {
        const match = fieldsToUpdate.find((f) => f.id === field.id);
        if (match && field.order !== match.order) {
          field.order = match.order;
          orderModified = true;
        }
      });

      return orderModified;
    },
    // this is a temporary fix for missing form fields found in few old forms
    async fixMissingFields(fields) {
      const currentFields = new Set(fields.map((field) => field.id));
      const missingFields = AVAILABLE_FORM_FIELDS.filter(
        (field) => !currentFields.has(field.id)
      );
      this.fields = fields.concat(missingFields);
      let isOrderModified = false;
      if (this.form.settings.sync.active) {
        isOrderModified = this.fixFieldOrder(this.fields);
      }
      if (missingFields.length || isOrderModified) {
        await this.saveFields();
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.container {
  max-width: 60%;
  margin-left: auto;
  margin-right: auto;
}

.address-header {
  display: flex;
  justify-content: space-between;
  padding-bottom: 20px;
  border-bottom: 1px solid #e1e2e8;
  label {
    cursor: pointer;
    font-weight: 700;
    font-size: 0.875rem;
    line-height: 1rem;
  }
}

.container .field + .field {
  margin-top: 1rem;
}

.optin-label {
  color: #000;
  font-size: 16px;
  font-style: normal;
  font-weight: 800;
  line-height: 20px;
}
.address {
  ::v-deep .bb-card__body {
    padding-left: 0 !important;
    padding-right: 0 !important;
  }
}
</style>
