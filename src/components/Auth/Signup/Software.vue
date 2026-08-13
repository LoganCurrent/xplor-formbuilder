<template>
  <BbCard class="bb-card">
    <h1>Connect to your booking software</h1>
    <BBForm @submit.prevent>
      <BBFormItem>
        <label>Choose your software</label>
        <div>
          <ApolloSelect
            v-model="booking.software"
            :choices="softwaresChoices"
            placeholder="Booking Softwares"
            style="width: 100%"
            @change="($event) => validateField($event, 'software')"
            :error="fieldErrors.software"
          />
        </div>
      </BBFormItem>
      <BBFormItem style="text-align: center; margin-top: 1.5rem">
        <ApolloButton
          variant="primary"
          :loading="loading"
          @click.stop="pickSoftware"
          :disabled="!allFieldsValid"
          >Continue</ApolloButton
        >
      </BBFormItem>
    </BBForm>
  </BbCard>
</template>
<script>
import EventBus from '@/event-bus';

export default {
  computed: {
    softwaresChoices() {
      return this.softwares.map((software) => ({
        label: software.label,
        value: software.value,
      }));
    },
    allFieldsValid() {
      for (const key in this.bookingRules) {
        const rules = this.bookingRules[key];
        const value = this.booking[key];
        const hasError = rules.some((rule) => !rule.validator(value));
        if (hasError) {
          return false;
        }
      }
      return true;
    },
  },
  data() {
    return {
      loading: false,
      softwares: [
        {
          label: 'MINDBODY',
          value: 'mindbody',
        },
        {
          label: 'Pike13',
          value: 'pike',
        },
        {
          label: 'Mariana Tek',
          value: 'marianatek',
        },
        {
          label: 'Zingfit',
          value: 'zingfit',
        },
      ],
      booking: {
        software: null,
      },
      bookingRules: {
        software: [
          {
            message: 'Please select a software',
            validator: (value) => {
              return value && value.length > 0;
            },
          },
        ],
      },
      fieldErrors: {
        software: '',
      },
    };
  },
  methods: {
    validateField(value, field) {
      const rules = this.bookingRules[field];
      const failedRule = rules.find((rule) => !rule.validator(value));
      this.fieldErrors[field] = failedRule?.message ?? '';
    },
    pickSoftware() {
      this.loading = true;
      localStorage.setItem('brandbotSelectedVendor', this.booking.software);
      EventBus.$emit('signup.software.done', this.booking.software);
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card {
  max-width: 500px;
  width: 500px;
  min-width: 500px;
  border: none;
}

.bb-card h1 {
  font-size: 1.75rem;
  color: #00152a;
  margin-bottom: 2.5rem;
}
</style>
