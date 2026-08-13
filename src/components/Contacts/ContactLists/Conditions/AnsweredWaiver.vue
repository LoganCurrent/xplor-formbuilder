<template>
  <div data-test-answered-waiver class="sidebar-inner" style="width: 100%">
    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">1</span>
      </div>
      <div
        data-test-answered-waiver-name
        style="width: 91.67%"
        class="v2__heading bb-col"
      >
        Which Waiver did the contact fill out?
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 2rem">
      <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
        <ApolloSelect
          v-model="selected_form"
          filterable
          placeholder="Select a waiver"
          style="width: 100%"
          value-key="uuid"
          @change="fetchFields"
          :choices="formChoices"
        />
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">3</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        Did they answer a custom question?
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 2rem">
      <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
        <ApolloChoicelist
          v-model="answered_custom"
          name="answered-custom"
          :choices="[
            { label: 'Yes', value: true },
            { label: 'No', value: false },
          ]"
        />
      </div>
    </div>

    <div v-if="answered_custom">
      <div class="bb-row" style="margin-bottom: 1.25rem">
        <div class="bb-col" style="width: 8.33%">
          <span class="step-circle">4</span>
        </div>
        <div
          data-test-answered-waiver-question
          style="width: 91.67%"
          class="v2__heading bb-col"
        >
          What question did they answer?
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 2rem">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <ApolloSelect
            v-model="selected_field"
            filterable
            placeholder="Select a question"
            style="width: 100%"
            :disabled="!fields.length"
            :loading="fieldsLoading"
            value-key="id"
            @change="fetchAnswers(selected_field, true)"
            :choices="fieldChoices"
          />
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 1.25rem" v-if="selected_field">
        <div class="bb-col" style="width: 8.33%">
          <span class="step-circle">5</span>
        </div>
        <div style="width: 91.67%" class="v2__heading bb-col">
          What was their answer?
        </div>
      </div>

      <div class="bb-row">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <BbCard
            :shadow="'none'"
            style="margin-bottom: 2rem"
            v-if="selected_field"
            v-loading="answersLoading"
          >
            <div class="" style="margin-bottom: 1.5rem">Options</div>
            <div v-if="selected_field.type === 'text'">
              <ApolloChoicelist
                v-model="option"
                name="option"
                :choices="[
                  { label: 'Is', value: 'is' },
                  { label: 'Is not', value: 'is-not' },
                  { label: 'Contains', value: 'contains' },
                  { label: 'Does not contain', value: 'contains-not' },
                ]"
              />
              <ApolloInput v-model="answer" size="small" v-if="option" />
            </div>
            <div
              v-if="
                selected_field.type === 'dropdown' ||
                selected_field.type === 'multi'
              "
            >
              <ApolloChoicelist
                v-model="option"
                name="option"
                :choices="[
                  { label: 'Is', value: 'is' },
                  { label: 'Is not', value: 'is-not' },
                ]"
              />
              <ApolloSelect
                v-model="answer"
                filterable
                placeholder="Answer"
                size="small"
                v-if="option"
                :mode="selected_field.type === 'multi' ? 'multi' : 'single'"
                :choices="fieldAnswerChoices"
                style="width: 100%"
              />
            </div>

            <div v-if="selected_field.type === 'rating'">
              <ApolloChoicelist
                v-model="comparison"
                name="comparison"
                :choices="[
                  { label: 'Rating less than', value: 'less' },
                  { label: 'Rating exactly', value: 'exactly' },
                  { label: 'Rating more than', value: 'more' },
                  { label: 'Rating between', value: 'between' },
                ]"
              />
              <div class="options" v-if="comparison">
                <ApolloNumberInput v-model="answer" :showControls="true" />
                <span v-if="comparison === 'between'">and</span>
                <ApolloNumberInput
                  v-model="answer_2"
                  :showControls="true"
                  v-if="comparison === 'between'"
                />
              </div>
            </div>
          </BbCard>
        </div>
      </div>
    </div>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="$store.getters.featureFlags.newCustomAutomationSegment"
    />
    <div class="form-group" v-else>
      <button
        data-test-answered-waiver-save-btn
        type="button"
        class="xpl-button xpl-button--primary"
        @click="commitCondition"
        :disabled="isBtnDisabled"
      >
        Save this condition
      </button>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['condition', 'editedRule', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  data() {
    return {
      answersLoading: false,
      fieldsLoading: false,
      answered_custom: false,
      timeframe: null,
      forms: [],
      selected_form: null,
      fields: [],
      selected_field: null,
      option: null,
      answer: null,
      answer_2: null,
      field_answers: [],
      comparison: null,
    };
  },
  created() {
    this.fetchForms();

    if (this.editedRule) {
      this.selected_form = this.editedRule.form;
      this.selected_field = this.editedRule.field;
      this.answer = this.editedRule.answer;
      this.answer_2 = this.editedRule.answer_2;
      this.comparison = this.editedRule.comparison;
      this.option = this.editedRule.option;
      this.answered_custom = this.editedRule.answered_custom;

      if (this.selected_form) {
        let bb = this.selected_form.fields.filter((item) =>
          item.id.includes('custom_')
        );
        this.fields = bb;

        //this.fetchFields(this.selected_form);
        this.fieldsLoading = false;
      }

      if (this.selected_field) {
        this.fetchAnswers(this.selected_field);
      }
    }
  },
  methods: {
    fetchForms() {
      api
        .getWaiversSmall()
        .then((response) => {
          const waivers = Array.isArray(response?.waivers)
            ? response.waivers
            : [];
          this.forms = waivers;
          this.$store.dispatch('getAllSegmentWaivers', waivers);
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchFields(form) {
      this.fieldsLoading = true;
      if (!this.editedRule) {
        this.selected_field = null;
      }

      const formList = this.$store.getters.ConditionsWaiver;

      if (form && formList.length) {
        let myform = formList.find((item) => item.uuid === form.uuid);
        let filteredCustomFields = myform.fields.filter((item) =>
          item.id.includes('custom_')
        );
        this.fieldsLoading = false;
        this.fields = filteredCustomFields;
      }
    },
    fetchAnswers(customField, flag) {
      if (!this.editedRule) {
        this.answer = null;
        this.answer_2 = null;
        this.option = null;
      }
      if (customField.type === 'text' || customField.type === 'rating') {
        return;
      }

      this.answersLoading = true;

      if (flag) {
        this.answer = [];
      }
      this.answersLoading = false;
      this.field_answers = this.fields
        .filter((item) => item.id === customField.id)[0]
        .options.map((item) => item.label);
    },
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        answered_custom: this.answered_custom,
        form: this.selected_form,
        field: this.selected_field,
        answer: this.answer,
        answer_2: this.answer_2,
        comparison: this.comparison,
        option: this.option,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
  computed: {
    formChoices() {
      return this.forms.map((item) => ({
        label: item.name,
        value: item,
      }));
    },
    fieldChoices() {
      return this.fields.map((item) => ({
        label: `${item.label} -- (${item.type})`,
        value: item,
      }));
    },
    fieldAnswerChoices() {
      return this.field_answers.map((item) => ({
        label: item,
        value: item,
      }));
    },
    isBtnDisabled() {
      if (this.selected_form && this.answered_custom === false) {
        return false;
      }
      if (
        this.selected_form &&
        this.answered_custom &&
        this.selected_field !== null &&
        this.answer !== '' &&
        this.answer !== null
      ) {
        if (this.selected_field.type === 'multi' && !this.answer.length)
          return true;
        return false;
      }
      return true;
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: this.isBtnDisabled,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
};
</script>
<style lang="scss" scoped>
.options {
  padding: 1.25rem;
  background-color: #f5f8fb;
  margin-bottom: 1.5rem;
}
</style>
