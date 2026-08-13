<template>
  <BBForm @submit.prevent>
    <div class="field" v-if="fieldName === 'country'">
      <label v-if="!shadow">{{ placeholder }}</label>
      <div>
        <ApolloSelect
          v-model="field"
          placeholder="Country"
          readonly
          style="width: 100%"
          :choices="countryChoices"
        />
      </div>
    </div>
    <div class="field" v-if="['country'].indexOf(fieldName) === -1">
      <label v-if="!shadow">{{ placeholder }}</label>
      <ApolloInput v-model="field" :placeholder="placeholder" readonly />
    </div>
    <div v-if="include !== null">
      <ApolloToggle
        active-text="Include"
        :model-value="include"
        :disabled="disabled"
        @input="emitValue"
      />
    </div>
  </BBForm>
</template>
<script>
import countries from '@/components/Auth/countries.json';
import EventBus from '@/event-bus';

export default {
  props: [
    'placeholder',
    'disabled',
    'include',
    'fieldName',
    'fieldIndex',
    'shadow',
  ],
  data() {
    return {
      field: null,
      countries,
      model: this.include,
    };
  },
  computed: {
    countryChoices() {
      return this.countries.map((c) => ({
        label: c.label,
        value: c.value,
      }));
    },
  },
  methods: {
    emitValue(value) {
      EventBus.$emit('forms.update.field', this.fieldIndex, value);
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-form {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.field {
  width: 70%;
}
</style>
