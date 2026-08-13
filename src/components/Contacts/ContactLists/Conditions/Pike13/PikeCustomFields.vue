<template>
  <div class="sidebar-inner" style="width: 100%">
    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1.25rem">
        <div class="bb-col" style="width: 8.33%">
          <span class="step-circle">1</span>
        </div>
        <div style="width: 91.67%" class="v2__heading bb-col">
          What custom field?
        </div>
      </div>

      <div class="bb-row">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <BBForm>
              <BBFormItem>
                <label>Field Name</label>
                <ApolloSelect
                  v-model="field"
                  filterable
                  placeholder="Choose a field"
                  style="width: 100%"
                  value-key="label"
                  :choices="fieldChoices"
                />
              </BBFormItem>
            </BBForm>
          </div>

          <BbCard :shadow="'none'" v-if="field">
            <div class="" style="margin-bottom: 1.5rem">
              Custom Field Options
            </div>

            <BBForm v-if="field && field.type === 'string'" @submit.prevent>
              <div class="bb-row">
                <ApolloChoicelist
                  v-model="option"
                  name="string-options"
                  key="string-options"
                  :choices="[
                    { label: 'Is', value: 'is' },
                    { label: 'Is not', value: 'is-not' },
                    { label: 'Contains', value: 'contains' },
                    { label: 'Does not contain', value: 'contains-not' },
                  ]"
                />
                <div class="bb-col" style="width: 95.83%; margin-left: 4.17%">
                  <ApolloInput
                    v-model="value"
                    size="small"
                    v-if="option === 'is'"
                  />
                </div>
              </div>
              <div class="bb-row">
                <div class="bb-col" style="width: 95.83%; margin-left: 4.17%">
                  <ApolloInput
                    v-model="value"
                    size="small"
                    v-if="option === 'is-not'"
                  />
                </div>
              </div>
              <div class="bb-row">
                <div class="bb-col" style="width: 95.83%; margin-left: 4.17%">
                  <ApolloInput
                    v-model="value"
                    size="small"
                    v-if="option === 'contains'"
                  />
                </div>
              </div>
              <div class="bb-row">
                <div class="bb-col" style="width: 95.83%; margin-left: 4.17%">
                  <ApolloInput
                    v-model="value"
                    size="small"
                    v-if="option === 'contains-not'"
                  />
                </div>
              </div>
            </BBForm>

            <BBForm v-if="field && field.type === 'boolean'" @submit.prevent>
              <ApolloChoicelist
                v-model="option"
                name="boolean-options"
                key="boolean-options"
                :choices="[
                  { label: 'Is true', value: 'true' },
                  { label: 'Is false', value: 'false' },
                ]"
              />
            </BBForm>

            <BBForm v-if="field && field.type === 'date'" @submit.prevent>
              <div class="display-caption">Relative</div>
              <ApolloChoicelist
                v-model="option"
                name="relative-options"
                key="relative-options"
                :choices="[
                  { label: 'More than', value: 'more' },
                  { label: 'Exactly', value: 'exactly' },
                  { label: 'Less than', value: 'less' },
                ]"
              />
              <div class="bb-row">
                <div
                  class="bb-col"
                  style="width: 95.83%; margin-left: 4.17%"
                  v-if="option === 'more'"
                >
                  <ApolloNumberInput v-model="value" size="small" :min="1" />
                  <span class="small">days ago</span>
                </div>
              </div>
              <div class="bb-row">
                <div
                  class="bb-col"
                  style="width: 95.83%; margin-left: 4.17%"
                  v-if="option === 'exactly'"
                >
                  <ApolloNumberInput v-model="value" size="small" :min="1" />
                  <span class="small">days ago</span>
                </div>
              </div>
              <div class="bb-row">
                <div
                  class="bb-col"
                  style="width: 95.83%; margin-left: 4.17%"
                  v-if="option === 'less'"
                >
                  <ApolloNumberInput v-model="value" size="small" :min="1" />
                  <span class="small">days ago</span>
                </div>
              </div>

              <div class="display-caption" style="margin-top: 1rem">
                Absolute
              </div>
              <ApolloChoicelist
                v-model="option"
                name="absolute-options"
                key="absolute-options"
                :choices="[
                  { label: 'After', value: 'after' },
                  { label: 'On', value: 'on' },
                  { label: 'Before', value: 'before' },
                ]"
              />
              <div class="bb-row">
                <div
                  class="bb-col"
                  style="width: 95.83%; margin-left: 4.17%"
                  v-if="option === 'after'"
                >
                  <ApolloInputDate
                    v-model="value_date"
                    placeholder="Select a date"
                    size="small"
                  />
                </div>
              </div>
              <div class="bb-row">
                <div
                  class="bb-col"
                  style="width: 95.83%; margin-left: 4.17%"
                  v-if="option === 'on'"
                >
                  <ApolloInputDate
                    v-model="value_date"
                    placeholder="Select a date"
                    size="small"
                  />
                </div>
              </div>
              <div class="bb-row">
                <div
                  class="bb-col"
                  style="width: 95.83%; margin-left: 4.17%"
                  v-if="option === 'before'"
                >
                  <ApolloInputDate
                    v-model="value_date"
                    placeholder="Select a date"
                    size="small"
                  />
                </div>
              </div>
            </BBForm>
          </BbCard>
        </div>
      </div>
    </div>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="
        $store.getters.featureFlags.newCustomAutomationSegment && !!cancelProps
      "
    />
    <BBForm v-else>
      <BBFormItem>
        <ApolloButton variant="primary" @click.stop="commitCondition"
          >Save this condition</ApolloButton
        >
      </BBFormItem>
    </BBForm>
  </div>
</template>
<script>
import * as api from '@/api';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';
import EventBus from '@/event-bus';

export default {
  props: ['condition', 'editedRule', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  computed: {
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: !this.fields.length,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
    fieldChoices() {
      return this.fields.map((field) => ({
        label: field.label,
        value: field,
      }));
    },
  },
  data() {
    return {
      field: null,
      fields: [],
      option: null,
      value: null,
      value_date: null,
    };
  },
  created() {
    this.fetchFields();

    if (this.editedRule) {
      this.field = this.editedRule.field;
      this.option = this.editedRule.option;
      this.value = this.editedRule.value;
      this.value_date = this.editedRule.value_date;
    }
  },
  methods: {
    fetchFields() {
      api
        .getPikeCustomFields()
        .then((response) => {
          this.fields = response.fields;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        field: this.field,
        option: this.option,
        value: this.value,
        value_date: this.value_date,
      };

      EventBus.$emit('conditions_selection.commit', payload);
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
