<template>
  <div>
    <div
      data-test-waiver-builder
      class="display-medium"
      style="margin-bottom: 2rem"
    >
      Waiver Builder
    </div>
    <div
      style="display: flex; justify-content: center; margin-bottom: 2rem"
      v-if="form.settings.sync.active"
    >
      <CustomAlert
        style="max-width: 60%; width: 100%"
        title="Vendor sync is enabled"
        description="Please go to Advanced Options to edit your settings."
        type="warning"
        :closable="false"
      ></CustomAlert>
    </div>
    <div
      style="display: flex; justify-content: center; margin-bottom: 2rem"
      v-if="!form.settings.sync.active && currentVendor === 'mindbody'"
    >
      <CustomAlert
        style="max-width: 60%; width: 100%; font-size: 12px"
        type="info"
        :closable="false"
      >
        Waiver integration with your booking software is not active. Would you
        like to <a :href="form.uuid + '?tab=advanced'">activate it</a>?
      </CustomAlert>
    </div>
    <div class="container">
      <div class="display-small" style="margin-bottom: 0.875rem">
        Standard Questions
      </div>
      <BbCard
        class="field bb-card"
        :body-style="{ opacity: field.include ? 1 : 0.3 }"
        :key="field.index"
        v-for="field in nonAddressStandardFields"
      >
        <StandardField
          :key="field.index"
          :fieldIndex="field.index"
          :placeholder="field.label"
          :include="
            ['email', 'first_name', 'last_name'].indexOf(field.id) > -1
              ? null
              : field.include
          "
          :fieldName="field.id"
          :disabled="isDisabled"
        />
      </BbCard>

      <BbCard class="field bb-card">
        <div class="address-header">
          <label data-test-address-label> Address</label>
          <ApolloToggle
            data-test-address-include-switch
            active-text="Include"
            :model-value="primaryAddressField"
            @input="toggleAddressInclude"
            :disabled="isDisabled"
          />
        </div>
        <BbCard
          class="bb-card address"
          :style="'border: none;'"
          :body-style="{ opacity: field.include ? 1 : 0.3 }"
          :shadow="'none'"
          :key="field.index"
          v-for="field in addressStandardFields"
        >
          <VendorField
            v-if="$store.getters.featureFlags.requiredFieldsInWaivers"
            :key="field.id"
            :fieldIndex="field.index"
            :include="field.include"
            :placeholder="field.label"
            :fieldName="field.id"
            :required="field.required"
            :disabled="isDisabled"
          />
          <StandardField
            v-else
            :shadow="'none'"
            :key="field.index"
            :fieldIndex="field.index"
            :placeholder="field.label"
            :include="field.include"
            :fieldName="field.id"
            :disabled="isDisabled"
          />
        </BbCard>
      </BbCard>

      <div style="margin-top: 1rem" v-if="syncActive">
        <BbCard
          data-test-sync
          class="field bb-card"
          :body-style="{ opacity: field.include ? 1 : 0.3 }"
          v-for="field in nonEmergencyVendorFields"
          :key="field.index"
        >
          <VendorField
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
          v-if="currentVendor === 'mindbody' || currentVendor === 'marianatek'"
        >
          <label>Emergency Contact</label>
          <BbCard
            class="bb-card address"
            :style="'border: none;'"
            :body-style="{ opacity: field.include ? 1 : 0.3 }"
            :shadow="'none'"
            :key="field.index"
            v-for="field in emergencyVendorFields"
          >
            <VendorField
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
          <div class="field" v-for="field in customFields" :key="field.id">
            <CustomField
              :key="field.index"
              :fieldIndex="field.index"
              :type="field.type"
              :placeholder="field.label"
              :options="field.options"
              :low="field.low"
              :high="field.high"
              :required="field.required"
              :disabled="form.deleted_at"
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
            Add a Custom Question to this Waiver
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
              variant="secondary"
              @click.stop="pickFieldType('dropdown')"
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
              data-test-add-custom-question-option-textinput-button
              size="sm"
              variant="secondary"
              @click.stop="pickFieldType('text')"
              >Text Input</ApolloButton
            >
            <ApolloButton
              data-test-add-custom-question-option-rating-button
              size="sm"
              variant="secondary"
              @click.stop="pickFieldType('rating')"
              :disabled="form.deleted_at"
              >Rating</ApolloButton
            >
          </div>
        </BBFormItem>
        <InputText v-if="fieldType === 'text'" :field="editingField" />
        <Dropdown v-if="fieldType === 'dropdown'" :field="editingField" />
        <Multiselect v-if="fieldType === 'multi'" :field="editingField" />
        <Rating v-if="fieldType === 'rating'" :field="editingField" />
      </BBForm>

      <BbCard class="bb-card" style="margin-bottom: 1rem">
        <BBForm style="display: block" @submit.prevent>
          <BBFormItem>
            <div
              v-if="$store.getters.featureFlags.editableWaiverHeaders"
              class="label-wrapper"
            >
              <span
                :key="`waiver-title-${editingLabel}`"
                :class="{
                  'edit-border': editingLabel,
                  'placeholder-text': !waiverTitle && !editingLabel,
                  'label-text': true,
                }"
                :contenteditable="editingLabel && !isDisabled ? true : false"
                ref="waiverLabel"
                data-test-liability-waiver
                @blur="handleLabelBlur"
                @keydown="handleKeyDown"
                @input="handleLabelInput"
                >{{ displayTitle }}</span
              >
              <span v-if="editingLabel" class="character-count">
                {{ characterCount }}/{{ MAX_LABEL_LENGTH }}
              </span>
              <ApolloIcon
                icon="pen-2"
                class="edit-pencil-icon"
                @click="startEditingWaiverHeader"
                v-if="!editingLabel && !isDisabled"
                data-testid="waiver-label-pencil"
              />
            </div>
            <label v-else data-test-liability-waiver>Liability Waiver</label>
            <BBRichTextEditor
              v-model="waiver"
              placeholder="Add your Liability Waiver"
              @click.stop
            />
          </BBFormItem>
          <BBFormItem>
            <label>Require a checkbox or a signature?</label>
            <div>
              <ApolloChoicelist
                v-model="signature"
                name="signature"
                :disabled="isLocked"
                :choices="[
                  { label: 'Signature', value: true },
                  { label: 'Checkbox', value: false },
                ]"
              />
            </div>
          </BBFormItem>
          <BBFormItem>
            <ApolloButton
              variant="primary"
              @click.stop="saveWaiver"
              :disabled="isDisabled"
              >Save</ApolloButton
            >
          </BBFormItem>
        </BBForm>
      </BbCard>

      <BbCard class="bb-card" style="margin-top: 1rem">
        <div class="display-small" style="margin-bottom: 1rem">
          Call to Action Design
        </div>
        <BBForm style="display: block">
          <BBFormItem>
            <label>Button Text</label>
            <ApolloInput
              v-model="template.btn_text"
              placeholder="Submit"
              :disabled="isDisabled"
            />
          </BBFormItem>
          <BBFormItem>
            <label>Button Color</label>
            <div>
              <ApolloInputColor
                data-test-call-to-action-color-picker
                v-model="template.btn_color"
                :disabled="isDisabled"
              />
            </div>
          </BBFormItem>
          <BBFormItem>
            <ApolloButton
              data-test-call-to-action-save
              variant="primary"
              :disabled="isDisabled"
              @click.stop="saveCTA"
              >Save</ApolloButton
            >
          </BBFormItem>
        </BBForm>
      </BbCard>
    </div>
  </div>
</template>
<script>
import { updateForm } from '@/api';
import EventBus from '@/event-bus';
import { deleteReactive } from '@/utils/vue3-upgrade';
import StandardField from './Fields/StandardField.vue';
import VendorField from './Fields/VendorField.vue';
import CustomField from './Fields/CustomField.vue';
import InputText from './Fields/CustomFields/InputText.vue';
import Dropdown from './Fields/CustomFields/Dropdown.vue';
import Multiselect from './Fields/CustomFields/Multiselect.vue';
import Rating from './Fields/CustomFields/Rating.vue';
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
    SortableList,
  },
  data() {
    return {
      currentVendor: this.$store.getters.currentUserActiveVendor,
      waiver: '',
      signature: false,
      syncActive: false,
      addCustom: false,
      fieldType: null,
      editingField: null,
      fields: [],
      template: {
        btn_color: '',
        btn_text: 'Submit',
      },
      isLocked: this.form.access === 'READ_ONLY',
      editingLabel: false,
      originalLabel: '',
      waiverTitle: null,
      characterCount: 0,
      MAX_LABEL_LENGTH: 150,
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
  },
  created() {
    const { fields } = this.form;
    // XPL-1305: backfill standard questions (e.g. Birthday) that may be
    // absent from a newly created or older waiver, mirroring FormBuilder's
    // fixMissingFields. Without this, fields like Birthday never appear in
    // the waiver builder even though they do on forms.
    const { fields: mergedFields, added } =
      this.fillMissingStandardFields(fields);
    this.fields = mergedFields.sort((one, two) => one.order - two.order);

    this.syncActive = this.form.settings.sync.active;
    this.waiver = this.form.settings.liability_waiver;
    this.signature = this.form.settings.signature;
    this.template.btn_text = this.form.settings.template.btn_text;
    this.template.btn_color = this.form.settings.template.btn_color;
    this.waiverTitle =
      this.form.settings.liability_waiver_title !== undefined
        ? this.form.settings.liability_waiver_title
        : 'Liability Waiver';
    this.characterCount = this.waiverTitle?.length || 0;

    // Persist any standard questions backfilled above so the waiver keeps
    // them on subsequent loads. Skipped for read-only / deleted waivers.
    if (added && !this.isDisabled) {
      this.saveFields();
    }
  },
  beforeUnmount() {
    EventBus.$off('forms.update.field');
    EventBus.$off('forms.update.required');
    EventBus.$off('field.commit');
    EventBus.$off('field.edit');
    EventBus.$off('field.remove');
    EventBus.$off('field.cancel');
  },
  computed: {
    displayTitle() {
      return this.waiverTitle?.length > 0
        ? this.waiverTitle
        : 'Add Section Header';
    },
    isDisabled() {
      return this.isLocked || this.form.deleted_at;
    },
    standardFields() {
      const standardFields = this.fields;

      // We do this to maintain true index in fields array
      standardFields.forEach((f, k) => {
        standardFields[k].index = k;
      });
      return standardFields.filter(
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
      const nonAddressStandardFields = this.fields;

      // We do this to maintain true index in fields array
      nonAddressStandardFields.forEach((f, k) => {
        nonAddressStandardFields[k].index = k;
      });
      return nonAddressStandardFields.filter(
        (f) => ['email', 'first_name', 'last_name', 'phone'].indexOf(f.id) > -1
      );
    },
    addressStandardFields() {
      const addressStandardFields = this.fields;

      // We do this to maintain true index in fields array
      addressStandardFields.forEach((f, k) => {
        addressStandardFields[k].index = k;
      });
      return addressStandardFields.filter(
        (f) =>
          [
            'address_1',
            'address_2',
            'state',
            'city',
            'zipcode',
            'country',
          ].indexOf(f.id) > -1
      );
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
      let vFields = [
        'password',
        'birthday',
        'emg_email',
        'emg_name',
        'emg_phone',
        'emg_relationship',
        'referral_source',
      ];

      const vendor = this.$store.getters.contextAccount.active_vendors[0];

      if (vendor === 'pike13') {
        vFields = vFields.filter(
          (f) => ['password', 'birthday'].indexOf(f) > -1
        );
      }

      const vendorFields = this.fields;

      // We do this to maintain true index in fields array
      vendorFields.forEach((f, k) => {
        vendorFields[k].index = k;
      });

      return vendorFields.filter((f) => vFields.indexOf(f.id) > -1);
    },
    nonEmergencyVendorFields() {
      const nonEmergencyVendorFields = this.fields;

      // We do this to maintain true index in fields array
      nonEmergencyVendorFields.forEach((f, k) => {
        nonEmergencyVendorFields[k].index = k;
      });
      let vFields = ['password', 'birthday', 'referral_source'];

      const vendor = this.$store.getters.contextAccount.active_vendors[0];

      if (vendor === 'pike13') {
        vFields = vFields.filter(
          (f) => ['password', 'birthday'].indexOf(f) > -1
        );
      }
      if (vendor === 'marianatek') {
        vFields = vFields.filter((f) => ['birthday'].indexOf(f) > -1);
      }
      return nonEmergencyVendorFields.filter((f) => vFields.indexOf(f.id) > -1);
    },
    emergencyVendorFields() {
      const emergencyVendorFields = this.fields;

      // We do this to maintain true index in fields array
      emergencyVendorFields.forEach((f, k) => {
        emergencyVendorFields[k].index = k;
      });
      let vFields = ['emg_email', 'emg_name', 'emg_phone', 'emg_relationship'];
      return emergencyVendorFields.filter((f) => vFields.indexOf(f.id) > -1);
    },
  },
  methods: {
    moveCursorToEnd(element) {
      const range = document.createRange();
      range.selectNodeContents(element);
      range.collapse(false);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    },
    updatedOrder() {
      // eslint-disable-next-line
      const fields = this.fields.map((f, i) => {
        const field = this.fields[i];
        field.order = i;
        return field;
      });

      this.saveFields();
    },
    // XPL-1305: returns the waiver fields augmented with any standard
    // questions from AVAILABLE_FORM_FIELDS that are not already present
    // (e.g. Birthday), along with whether anything was added.
    fillMissingStandardFields(fields) {
      const currentFields = new Set(fields.map((field) => field.id));
      const missingFields = AVAILABLE_FORM_FIELDS.filter(
        (field) => !currentFields.has(field.id)
      );
      return {
        fields: fields.concat(missingFields),
        added: missingFields.length > 0,
      };
    },
    async saveFields() {
      const payload = {
        fields: this.fields,
      };
      try {
        const response = await updateForm(this.form.id, payload);
        EventBus.$emit('form:refresh');
        this.$message({ type: 'success', message: response });
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    saveWaiver() {
      const payload = {
        waiver: this.waiver,
        signature: this.signature,
      };

      updateForm(this.form.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    startEditingWaiverHeader() {
      if (this.isDisabled) return;

      this.originalLabel = this.waiverTitle || '';
      this.characterCount = this.originalLabel?.length || 0;

      this.editingLabel = true;

      this.$nextTick(() => {
        const labelElement = this.$refs.waiverLabel;
        if (labelElement) {
          // Clear placeholder text if empty
          if (!this.waiverTitle) {
            labelElement.textContent = '';
          }
          labelElement.focus();
          // Move cursor to end
          this.moveCursorToEnd(labelElement);
        }
      });
    },

    handleLabelBlur() {
      if (this.editingLabel) {
        const labelElement = this.$refs.waiverLabel;

        if (labelElement) {
          const newLabel = labelElement.textContent.trim();

          if (newLabel !== this.originalLabel) {
            // Update the title (can be empty)
            this.waiverTitle = newLabel;
            this.characterCount = newLabel.length;
            this.saveWaiverTitle();
          } else {
            this.waiverTitle = this.originalLabel || '';
            this.characterCount = this.waiverTitle.length;
          }
        }

        this.originalLabel = '';
        this.editingLabel = false;
      }
    },

    handleKeyDown(event) {
      const labelElement = this.$refs.waiverLabel;
      if (!labelElement) return;

      // Exit editing when Escape key is pressed
      if (event.key === 'Escape') {
        event.preventDefault();

        // Reset the content to original label
        labelElement.textContent = this.originalLabel || '';

        // Reset the title to original
        this.waiverTitle = this.originalLabel || '';
        this.characterCount = this.originalLabel?.length || 0;

        this.originalLabel = '';
        this.editingLabel = false;
      } else if (event.key === 'Enter') {
        event.preventDefault();
        labelElement.blur();
      }
    },
    handleLabelInput(event) {
      if (this.editingLabel) {
        const newText = event.target.textContent || '';
        // Enforce character limit
        if (newText.length > this.MAX_LABEL_LENGTH) {
          event.target.textContent = newText.substring(
            0,
            this.MAX_LABEL_LENGTH
          );
          // Move cursor to end
          this.moveCursorToEnd(event.target);
        }
        this.characterCount = event.target.textContent.length;
      }
    },

    saveWaiverTitle() {
      const originalValue = this.originalLabel || '';
      const payload = {
        settings: {
          ...this.form.settings,
          liability_waiver_title: this.waiverTitle,
        },
      };

      updateForm(this.form.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          EventBus.$emit('form:refresh');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          this.waiverTitle = originalValue;
        });
    },
    pickFieldType(type) {
      this.fieldType = type;
      this.addCustom = true;
    },
    async toggleAddressInclude(include) {
      this.addressStandardFields.forEach((field) => {
        field.include = include;
      });
      this.saveFields();
    },
    saveCTA() {
      const payload = {
        settings: {
          template: this.form.settings.template,
        },
      };

      payload.settings.template.btn_color = this.template.btn_color;
      payload.settings.template.btn_text = this.template.btn_text;

      updateForm(this.form.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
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

.address {
  ::v-deep .bb-card__body {
    padding: 1rem 0 0 0 !important;
  }
  ::v-deep .field label {
    margin-bottom: 0;
  }
}

.label-wrapper {
  display: flex;
  align-items: center;
  margin-bottom: 0.5rem;
}
.label-text {
  max-width: 600px;
  display: inline-block;
  overflow-wrap: anywhere;
  font-weight: 700;
}

.edit-pencil-icon {
  color: #000;
  cursor: pointer;
  opacity: 0.7;
  margin-left: 8px;
}

.edit-pencil-icon:hover {
  opacity: 1;
}

.edit-border {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 2px 8px;
  outline: none;
  min-width: 100px;
}
.placeholder-text {
  color: #c0c4cc;
}

.character-count {
  font-size: 12px;
  color: #909399;
  margin-left: 8px;
}
</style>
