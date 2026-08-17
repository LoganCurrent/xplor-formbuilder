<template>
  <BBForm @submit.prevent>
    <div v-for="field in fields" :key="field.order">
      <hr v-if="field.type === 'divider'" />
      <BBFormItem v-if="field.type !== 'divider'">
        <label>{{ field.label }}</label>

        <ApolloInput
          type="number"
          v-model.number="localFields[field.key]"
          :placeholder="field.placeholder"
          v-if="field.type === 'number'"
          style="width: 100%"
          @change="$emit('validate', localFields[field.key], field)"
          :error="fieldErrors[field.key]"
        />

        <ApolloInput
          type="text"
          v-model="localFields[field.key]"
          :placeholder="field.placeholder"
          v-if="field.type === 'text'"
          style="width: 100%"
          @change="$emit('validate', localFields[field.key], field)"
          :error="fieldErrors[field.key]"
        />

        <ApolloInput
          multiline
          v-model="localFields[field.key]"
          :placeholder="field.placeholder"
          v-if="field.type === 'long-text'"
          style="width: 100%"
          @change="$emit('validate', localFields[field.key], field)"
          :error="fieldErrors[field.key]"
        />

        <LandingPageFontSelect
          v-if="field.type === 'font-family'"
          :model-value="localFields[field.key]"
          :placeholder="field.placeholder"
          :error="fieldErrors[field.key]"
          @update:model-value="localFields[field.key] = $event"
          @change="$emit('validate', localFields[field.key], field)"
          @preview="onFontPreview"
        />

        <div v-if="field.type === 'image'" class="image-field-actions">
          <ApolloInputFile
            accept="image/*"
            :data="{ key: field.key }"
            :http-request="onUpload"
            @change="$emit('validate', localFields[field.key], field)"
            :error="fieldErrors[field.key]"
          >
            <ApolloButton size="sm" variant="secondary">Change Image</ApolloButton>
          </ApolloInputFile>
          <ApolloButton
            v-if="localFields[field.key]"
            size="sm"
            variant="secondary"
            @click="clearImage(field)"
          >
            Remove
          </ApolloButton>
        </div>

        <div>
          <ApolloInputColor
            size="medium"
            show-alpha
            v-model="localFields[field.key]"
            v-if="field.type === 'color'"
            @change="$emit('validate', localFields[field.key], field)"
            :error="fieldErrors[field.key]"
          />
        </div>
        <div class="display-caption subdued">
          {{ field.helper }}
        </div>
      </BBFormItem>
    </div>
  </BBForm>
</template>
<script>
import LandingPageFontSelect from '@/components/CheckoutFlows/LandingPageFontSelect.vue';

export default {
  name: 'LandingPageChromeFields',
  components: {
    LandingPageFontSelect,
  },
  props: {
    fields: {
      type: Array,
      default: () => [],
    },
    formFields: {
      type: Object,
      required: true,
    },
    fieldErrors: {
      type: Object,
      default: () => ({}),
    },
    fontChoices: {
      type: Array,
      default: () => [],
    },
  },
  computed: {
    localFields() {
      return this.formFields;
    },
  },
  methods: {
    onUpload(payload) {
      this.$emit('upload', payload);
    },
    clearImage(field) {
      this.$emit('clear-image', field.key);
    },
    onFontPreview(font) {
      this.$emit('preview-font', font);
    },
  },
};
</script>
<style scoped>
.display-caption.subdued {
  line-height: 1.25rem;
}
.image-field-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}
</style>
