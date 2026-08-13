<template>
  <div>
    <div class="bb-row heading">
      <div class="bb-col" style="width: 50%">
        <div class="display-medium">Reminder Settings</div>
      </div>
    </div>

    <BbCard
      class="bb-card"
      v-if="
        $store.getters.contextAccount.active_vendors.indexOf('zingfit') === -1
      "
    >
      <div class="option">
        <ApolloCheckbox v-model="settings.registration" /> Send on Registration
      </div>
      <div class="inner-option">
        <div class="checkbox-with-label">
          <ApolloCheckbox v-model="settings.toggle_registration_email" />
          <span class="checkbox-label">Send an Email</span>
        </div>
        <BBForm v-if="settings.toggle_registration_email">
          <BBFormItem>
            <div style="margin-top: 1rem">
              <ApolloChoicelist
                v-model="settings.registration_template_filter"
                name="registration_template_filter"
                :choices="[
                  { label: 'Saved Templates', value: 'saved' },
                  {
                    label: `${$store.getters.brandName} Templates`,
                    value: 'brandbot',
                  },
                ]"
                @input="settings.registration_template = null"
              />
            </div>
            <label>Use the following template</label>
            <ApolloSelect
              v-model="settings.registration_template"
              style="width: 100%"
              value-key="id"
              :choices="registrationTemplateChoices"
            />
          </BBFormItem>
        </BBForm>
      </div>
      <div
        class="inner-option"
        v-if="
          $store.getters.contextAccount.active_vendors.indexOf('pike13') === -1
        "
      >
        <div class="checkbox-with-label">
          <ApolloCheckbox v-model="settings.toggle_registration_sms" />
          <span class="checkbox-label">Send a text message</span>
        </div>
        <BBForm v-if="settings.toggle_registration_sms">
          <BBFormItem>
            <label>Use the following message</label>
            <ApolloInput multiline v-model="settings.registration_sms" />
          </BBFormItem>
          <BBFormItem>
            <ClassRemindersPersonalizations />
          </BBFormItem>
        </BBForm>
      </div>
    </BbCard>

    <BbCard class="bb-card">
      <div class="option">
        <ApolloCheckbox v-model="settings.hour" /> Send an Hour Before Class
      </div>
      <div class="inner-option">
        <div class="checkbox-with-label">
          <ApolloCheckbox v-model="settings.toggle_hour_email" />
          <span class="checkbox-label">Send an Email</span>
        </div>
        <BBForm v-if="settings.toggle_hour_email">
          <BBFormItem>
            <div style="margin-top: 1rem">
              <ApolloChoicelist
                v-model="settings.hour_template_filter"
                name="hour_template_filter"
                :choices="hourTemplateFilterChoices"
                @input="settings.hour_template = null"
              />
            </div>
            <label>Use the following template</label>
            <ApolloSelect
              v-model="settings.hour_template"
              style="width: 100%"
              value-key="id"
              :choices="hourTemplateChoices"
            />
          </BBFormItem>
        </BBForm>
      </div>
      <div
        class="inner-option"
        v-if="
          $store.getters.contextAccount.active_vendors.indexOf('zingfit') ===
            -1 &&
          $store.getters.contextAccount.active_vendors.indexOf('pike13') === -1
        "
      >
        <div class="checkbox-with-label">
          <ApolloCheckbox v-model="settings.toggle_hour_sms" />
          <span class="checkbox-label">Send a text message</span>
        </div>
        <BBForm v-if="settings.toggle_hour_sms">
          <BBFormItem>
            <label>Use the following message</label>
            <ApolloInput multiline v-model="settings.hour_sms" />
          </BBFormItem>
          <BBFormItem>
            <ClassRemindersPersonalizations />
          </BBFormItem>
        </BBForm>
      </div>
    </BbCard>

    <BbCard class="bb-card">
      <div class="option">
        <ApolloCheckbox v-model="settings.fifteen_minutes" /> Send 15 Minutes
        Before Class
      </div>
      <div class="inner-option">
        <div class="checkbox-with-label">
          <ApolloCheckbox v-model="settings.toggle_fifteen_minutes_email" />
          <span class="checkbox-label">Send an Email</span>
        </div>
        <BBForm v-if="settings.toggle_fifteen_minutes_email">
          <BBFormItem>
            <div style="margin-top: 1rem">
              <ApolloChoicelist
                v-model="settings.fifteen_minutes_template_filter"
                name="fifteen_minutes_template_filter"
                :choices="fifteenMinutesTemplateFilterChoices"
                @input="settings.fifteen_minutes_template = null"
              />
            </div>
            <label>Use the following template</label>
            <ApolloSelect
              v-model="settings.fifteen_minutes_template"
              style="width: 100%"
              value-key="id"
              :choices="fifteenMinutesTemplateChoices"
            />
          </BBFormItem>
        </BBForm>
      </div>
      <div
        class="inner-option"
        v-if="
          $store.getters.contextAccount.active_vendors.indexOf('zingfit') ===
            -1 &&
          $store.getters.contextAccount.active_vendors.indexOf('pike13') === -1
        "
      >
        <div class="checkbox-with-label">
          <ApolloCheckbox v-model="settings.toggle_fifteen_minutes_sms" />
          <span class="checkbox-label">Send a text message</span>
        </div>
        <BBForm v-if="settings.toggle_fifteen_minutes_sms">
          <BBFormItem>
            <label>Use the following message</label>
            <ApolloInput multiline v-model="settings.fifteen_minutes_sms" />
          </BBFormItem>
          <BBFormItem>
            <ClassRemindersPersonalizations />
          </BBFormItem>
        </BBForm>
      </div>
    </BbCard>

    <BbCard class="bb-card">
      <div class="option">
        <ApolloCheckbox v-model="settings.five_minutes" /> Send 5 Minutes Before
        Class
      </div>
      <div class="inner-option">
        <div class="checkbox-with-label">
          <ApolloCheckbox v-model="settings.toggle_five_minutes_email" />
          <span class="checkbox-label">Send an Email</span>
        </div>
        <BBForm v-if="settings.toggle_five_minutes_email">
          <BBFormItem>
            <div style="margin-top: 1rem">
              <ApolloChoicelist
                v-model="settings.five_minutes_filter"
                name="five_minutes_filter"
                :choices="fiveMinutesTemplateFilterChoices"
                @input="settings.five_minutes_template = null"
              />
            </div>
            <label>Use the following template</label>
            <ApolloSelect
              v-model="settings.five_minutes_template"
              style="width: 100%"
              value-key="id"
              :choices="fiveMinutesTemplateChoices"
            />
          </BBFormItem>
        </BBForm>
      </div>
      <div
        class="inner-option"
        v-if="
          $store.getters.contextAccount.active_vendors.indexOf('zingfit') ===
            -1 &&
          $store.getters.contextAccount.active_vendors.indexOf('pike13') === -1
        "
      >
        <div class="checkbox-with-label">
          <ApolloCheckbox v-model="settings.toggle_five_minutes_sms" />
          <span class="checkbox-label">Send a text message</span>
        </div>
        <BBForm v-if="settings.toggle_five_minutes_sms">
          <BBFormItem>
            <label>Use the following message</label>
            <ApolloInput multiline v-model="settings.five_minutes_sms" />
          </BBFormItem>
          <BBFormItem>
            <ClassRemindersPersonalizations />
          </BBFormItem>
        </BBForm>
      </div>
    </BbCard>

    <div style="margin-top: 2rem; margin-bottom: 1rem">
      <ApolloCheckbox
        v-model="approval"
        label="I acknowledge that the messages we are sending are not commercial/marketing in nature."
      />
    </div>
    <ApolloButton
      variant="primary"
      @click="saveChanges"
      :disabled="!approval"
      :loading="loading"
      >Save Changes</ApolloButton
    >
  </div>
</template>
<script>
import {
  getClassReminderSettings,
  getClassRemindersTemplates,
  updateClassRemindersSettings,
} from '@/api';
import ClassRemindersPersonalizations from './ClassRemindersPersonalizations.vue';

export default {
  components: {
    ClassRemindersPersonalizations,
  },
  data() {
    return {
      registration_templates: [],
      hour_templates: [],
      fifteen_minutes_templates: [],
      five_minutes_templates: [],
      loading: false,
      loadingEnable: false,
      approval: false,

      settings: {
        enable: false,

        toggle_registration_email: false,
        toggle_registration_sms: false,
        registration: false,
        registration_template: null,
        registration_template_filter: 'brandbot',
        registration_sms: null,

        toggle_hour_email: false,
        toggle_hour_sms: false,
        hour: false,
        hour_template: null,
        hour_template_filter: 'brandbot',
        hour_sms: null,

        toggle_fifteen_minutes_email: false,
        toggle_fifteen_minutes_sms: false,
        fifteen_minutes: false,
        fifteen_minutes_template: null,
        fifteen_minutes_template_filter: 'brandbot',
        fifteen_minutes_sms: null,

        toggle_five_minutes_email: false,
        toggle_five_minutes_sms: false,
        five_minutes: false,
        five_minutes_template: null,
        five_minutes_filter: 'brandbot',
        five_minutes_sms: null,
      },
    };
  },
  created() {
    this.fetchClassReminderSettings();
  },
  computed: {
    showSavedTemplatesOption() {
      const contextAccount = this.$store.getters.contextAccount;
      return (
        contextAccount?.active_vendors.indexOf('zingfit') === -1 ||
        [1940, 1978, 1975, 1976, 1977].indexOf(Number(contextAccount?.id)) > -1
      );
    },
    hourTemplateFilterChoices() {
      const choices = [];
      if (this.showSavedTemplatesOption) {
        choices.push({ label: 'Saved Templates', value: 'saved' });
      }
      choices.push({
        label: `${this.$store.getters.brandName} Templates`,
        value: 'brandbot',
      });
      return choices;
    },
    fifteenMinutesTemplateFilterChoices() {
      const choices = [];
      if (this.showSavedTemplatesOption) {
        choices.push({ label: 'Saved Templates', value: 'saved' });
      }
      choices.push({
        label: `${this.$store.getters.brandName} Templates`,
        value: 'brandbot',
      });
      return choices;
    },
    fiveMinutesTemplateFilterChoices() {
      const choices = [];
      if (this.showSavedTemplatesOption) {
        choices.push({ label: 'Saved Templates', value: 'saved' });
      }
      choices.push({
        label: `${this.$store.getters.brandName} Templates`,
        value: 'brandbot',
      });
      return choices;
    },
    registrationTemplateChoices() {
      return this.registration_templates.map((template) => ({
        label: template.name,
        value: template.id,
      }));
    },
    hourTemplateChoices() {
      return this.hour_templates.map((template) => ({
        label: template.name,
        value: template.id,
      }));
    },
    fifteenMinutesTemplateChoices() {
      return this.fifteen_minutes_templates.map((template) => ({
        label: template.name,
        value: template.id,
      }));
    },
    fiveMinutesTemplateChoices() {
      return this.five_minutes_templates.map((template) => ({
        label: template.name,
        value: template.id,
      }));
    },
  },
  watch: {
    // eslint-disable-next-line
    'settings.registration_template_filter': function (newVal, oldVal) {
      this.getTemplates('registration', newVal);
    },
    // eslint-disable-next-line
    'settings.hour_template_filter': function (newVal, oldVal) {
      this.getTemplates('hour', newVal);
    },
    // eslint-disable-next-line
    'settings.fifteen_minutes_template_filter': function (newVal, oldVal) {
      this.getTemplates('fifteen_minutes', newVal);
    },
    // eslint-disable-next-line
    'settings.five_minutes_filter': function (newVal, oldVal) {
      this.getTemplates('five_minutes', newVal);
    },
  },
  methods: {
    fetchClassReminderSettings() {
      getClassReminderSettings()
        .then((response) => {
          this.settings = response.settings;
          this.getTemplates(
            'registration',
            this.settings.registration_template_filter
          );
          this.getTemplates('hour', this.settings.hour_template_filter);
          this.getTemplates(
            'fifteen_minutes',
            this.settings.fifteen_minutes_template_filter
          );
          this.getTemplates('five_minutes', this.settings.five_minutes_filter);
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    getTemplates(model, templateFilter) {
      getClassRemindersTemplates(templateFilter)
        .then((response) => {
          this[`${model}_templates`] = response.templates;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    saveChanges() {
      this.loading = true;
      const payload = {
        toggle_registration_email: this.settings.toggle_registration_email,
        toggle_registration_sms: this.settings.toggle_registration_sms,
        registration: this.settings.registration,
        registration_template: this.settings.registration_template,
        registration_template_filter:
          this.settings.registration_template_filter,
        registration_sms: this.settings.registration_sms,

        toggle_hour_email: this.settings.toggle_hour_email,
        toggle_hour_sms: this.settings.toggle_hour_sms,
        hour: this.settings.hour,
        hour_template: this.settings.hour_template,
        hour_template_filter: this.settings.hour_template_filter,
        hour_sms: this.settings.hour_sms,

        toggle_fifteen_minutes_email:
          this.settings.toggle_fifteen_minutes_email,
        toggle_fifteen_minutes_sms: this.settings.toggle_fifteen_minutes_sms,
        fifteen_minutes: this.settings.fifteen_minutes,
        fifteen_minutes_template: this.settings.fifteen_minutes_template,
        fifteen_minutes_template_filter:
          this.settings.fifteen_minutes_template_filter,
        fifteen_minutes_sms: this.settings.fifteen_minutes_sms,

        toggle_five_minutes_email: this.settings.toggle_five_minutes_email,
        toggle_five_minutes_sms: this.settings.toggle_five_minutes_sms,
        five_minutes: this.settings.five_minutes,
        five_minutes_template: this.settings.five_minutes_template,
        five_minutes_filter: this.settings.five_minutes_filter,
        five_minutes_sms: this.settings.five_minutes_sms,
      };
      updateClassRemindersSettings(payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
          this.fetchClassReminderSettings();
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
.display-medium {
  margin-bottom: 2.625rem;
}

.bb-card + .bb-card {
  margin-top: 1.5rem;
}

.option {
  font-weight: 700;
  line-height: 1.5;
  color: #00152a;
  margin-bottom: 1.875rem;
  display: flex;
  align-items: center;
}

.option xpl-checkbox,
.inner-option xpl-checkbox {
  margin-right: 0.625rem;
}

.inner-option {
  margin-left: 2.675rem;
  margin-top: 2.25rem;
}

.checkbox-with-label {
  display: flex;
  align-items: center;
}

.checkbox-label {
  flex: 1;
  line-height: 1.4;
  word-wrap: break-word;
}
</style>
