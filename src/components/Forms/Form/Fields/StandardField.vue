<template>
  <BBForm @submit.prevent>
    <div class="field" v-if="fieldName === 'country'">
      <label data-test-field-placeholder-country v-if="!shadow">{{
        placeholder
      }}</label>
      <div>
        <ApolloSelect
          data-test-country-dropdown
          v-model="field"
          placeholder="Country"
          readonly
          style="width: 100%"
          :style="{ opacity: include ? 1 : 0.3 }"
          :choices="countryChoices"
        />
      </div>
    </div>
    <div class="field" v-else>
      <label v-if="!showTooltip && !shadow" data-test-placeholder>{{
        placeholder
      }}</label>
      <ApolloTooltip
        v-if="showTooltip"
        class="item"
        effect="light"
        content="This a required field for MarianaTek account creation."
        placement="right"
        popper-class="mt-auto-account-creation-tooltip 2"
      >
        <label data-test-placeholder v-if="!shadow">{{ placeholder }}</label>
      </ApolloTooltip>
      <ApolloInput
        :style="{ opacity: include ? 1 : 0.3 }"
        data-test-field-input
        v-model="field"
        :placeholder="placeholder"
        readonly
      />
    </div>
    <div v-if="showIncludeSwitch">
      <ApolloToggle
        data-test-include-switch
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
    'vendorSyncSettings',
  ],
  data() {
    return {
      field: null,
      countries,
    };
  },

  methods: {
    emitValue(value) {
      EventBus.$emit('forms.update.field', this.fieldIndex, value);
    },
  },
  computed: {
    countryChoices() {
      return this.countries.map((c) => ({
        label: c.label,
        value: c.value,
      }));
    },
    showIncludeSwitch() {
      // Check if MT account and sync is on to hide include switch for required fields
      if (
        this.vendorSyncSettings.active &&
        ['first_name', 'last_name', 'phone'].includes(this.fieldName)
      ) {
        if (this.$store.getters.currentUserActiveVendor === 'marianatek') {
          return false;
        }
      }
      // Email fields are always included
      if (this.fieldName === 'email') {
        return false;
      }
      return true;
    },
    showTooltip() {
      // Check if account is MT
      if (this.$store.getters.currentUserActiveVendor === 'marianatek') {
        // Check is sync is on to show tooltip for required standard fields
        if (
          ['first_name', 'last_name', 'phone', 'email'].includes(
            this.fieldName
          ) &&
          this.vendorSyncSettings.active
        ) {
          return true;
        }
      }
      return false;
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
#waiver-checkbox {
  margin-bottom: 0;
  display: block;
}
</style>
