<template>
  <div :class="['input-wrapper', !emailValidationError ? 'no-errors' : '']">
    <ApolloInput
      v-model="localEmail"
      placeholder="Enter email(s)"
      :data-test-notification-email-input="testId"
      @input="onEmailInput"
      :error="emailValidationError"
    />
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';
import ApolloInput from '@/components/lib/ApolloInput.vue';

const props = defineProps({
  email: {
    type: String,
    default: '',
  },
  testId: {
    type: String,
    default: '',
  },
});

const emit = defineEmits(['email-change', 'validation-change']);

const localEmail = ref(props.email);
const emailValidationError = ref('');

watch(
  () => props.email,
  (newVal) => {
    localEmail.value = newVal;
  }
);

function onEmailInput() {
  validateEmails();
  emit('email-change', localEmail.value);
}

function validateEmails() {
  emailValidationError.value = '';

  if (!localEmail.value || !localEmail.value.trim()) {
    emitValidationChange();
    return;
  }

  const emails = localEmail.value
    .split(',')
    .map((email) => email.trim())
    .filter((email) => email);

  const invalidEmails = emails.filter((email) => !isValidEmail(email));

  if (invalidEmails.length > 0) {
    emailValidationError.value = 'Please enter a valid email';
  }

  emitValidationChange();
}

function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

function emitValidationChange() {
  emit('validation-change', {
    hasError: !!emailValidationError.value,
    errorMessage: emailValidationError.value,
  });
}

function validate() {
  validateEmails();
  return !emailValidationError.value;
}

defineExpose({
  validate,
  validateEmails,
  onEmailInput,
  localEmail,
  emailValidationError,
});

onMounted(() => {
  if (localEmail.value) {
    validateEmails();
  }
});
</script>

<style lang="scss" scoped>
.no-errors {
  ::v-deep(.xpl-input-wrapper) {
    border-color: #e1e2e8;
  }
}
.input-wrapper {
  width: calc(50% - 30px);
}
</style>
