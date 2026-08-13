<template>
  <div>
    <BBForm @submit.prevent v-if="fieldName === 'utm_campaign'">
      <div class="optin-field-container">
        <div class="toggle-label">
          <div class="label" v-if="fieldName === 'utm_campaign'">
            UTM Campaign
          </div>
        </div>
        <div class="field">
          <BBFormItem>
            <ApolloInput
              v-if="fieldName === 'utm_campaign'"
              data-test-field-input
              v-model="ruleFormCampaign.campaign"
              :placeholder="placeholder"
              @change="handleCampaignChange"
              :disabled="locked"
              :error="fieldErrors.campaign"
            />
          </BBFormItem>
        </div>
      </div>
    </BBForm>
    <BBForm @submit.prevent v-if="fieldName === 'utm_medium'">
      <div class="optin-field-container">
        <div class="toggle-label">
          <div class="label">UTM Medium</div>
        </div>
        <div class="field">
          <BBFormItem>
            <ApolloInput
              v-if="fieldName === 'utm_medium'"
              data-test-field-input
              v-model="ruleFormMedium.medium"
              :placeholder="placeholder"
              @change="handleMediumChange"
              :disabled="locked"
              :error="fieldErrors.medium"
            />
          </BBFormItem>
        </div>
      </div>
    </BBForm>
    <BBForm @submit.prevent v-if="fieldName === 'utm_source'">
      <div class="optin-field-container">
        <div class="toggle-label">
          <div class="label">UTM Source</div>
        </div>
        <div class="field">
          <BBFormItem>
            <ApolloInput
              v-if="fieldName === 'utm_source'"
              data-test-field-input
              v-model="ruleFormSource.source"
              :placeholder="placeholder"
              @change="handleSourceChange"
              :disabled="locked"
              :error="fieldErrors.source"
            />
          </BBFormItem>
        </div>
      </div>
    </BBForm>
  </div>
</template>
<script>
import EventBus from '@/event-bus';

export default {
  props: [
    'placeholder',
    'locked',
    'include',
    'fieldName',
    'fieldIndex',
    'UTMCampaign',
    'UTMMedium',
    'UTMSource',
  ],
  emits: ['update:utmCampaign', 'update:utmMedium', 'update:utmSource'],
  data() {
    return {
      field: null,
      model: this.include,
      ruleFormCampaign: {
        campaign: this.UTMCampaign || '',
      },
      ruleFormMedium: {
        medium: this.UTMMedium || '',
      },
      ruleFormSource: {
        source: this.UTMSource || '',
      },
      rules: {
        text: [
          {
            message:
              'Please input alphanumeric characters only. - and _ are allowed.',
            validator: (value) => {
              const regexp = /^[A-Za-z0-9_-]+$/;
              return !value || regexp.test(value);
            },
          },
        ],
      },
      fieldErrors: {
        campaign: '',
        medium: '',
        source: '',
      },
    };
  },
  methods: {
    validateField(value, field) {
      const rules = this.rules.text;
      const failedRule = rules.find((rule) => !rule.validator(value));
      this.fieldErrors[field] = failedRule ? failedRule.message : '';
      return !failedRule;
    },
    handleCampaignChange(value) {
      this.validateField(value, 'campaign');
      this.$emit('update:utmCampaign', value);
      this.saveCampaign();
    },
    handleMediumChange(value) {
      this.validateField(value, 'medium');
      this.$emit('update:utmMedium', value);
      this.saveMedium();
    },
    handleSourceChange(value) {
      this.validateField(value, 'source');
      this.$emit('update:utmSource', value);
      this.saveSource();
    },
    emitValue(value) {
      EventBus.$emit('forms.update.field', this.fieldIndex, value);
    },
    saveCampaign() {
      if (this.fieldErrors.campaign) {
        return;
      }

      EventBus.$emit(
        'forms.update.utm_campaign',
        this.fieldIndex,
        this.ruleFormCampaign.campaign
      );
    },
    saveMedium() {
      if (this.fieldErrors.medium) {
        return;
      }

      EventBus.$emit(
        'forms.update.utm_medium',
        this.fieldIndex,
        this.ruleFormMedium.medium
      );
    },
    saveSource() {
      if (this.fieldErrors.source) {
        return;
      }

      EventBus.$emit(
        'forms.update.utm_source',
        this.fieldIndex,
        this.ruleFormSource.source
      );
    },
  },
  computed: {},
};
</script>

<style lang="scss" scoped>
.field {
  width: 70%;
}

#waiver-checkbox {
  margin-bottom: 0;
  display: block;
}

.toggle-label {
  width: 100%;
  flex-basis: 100%;
  display: flex;
  flex-wrap: nowrap;
  justify-content: space-between;
  margin-bottom: 0;
}

.optin-field-container {
  display: flex;
  flex-direction: column;
  flex-basis: 100%;
  justify-content: space-between;
}

.label {
  color: rgb(48, 49, 51);
  font-size: 14px;
  font-weight: 700;
  line-height: 16px;
  margin-bottom: 1rem;
}

xpl-toggle {
  margin-bottom: 12px;
}
</style>
