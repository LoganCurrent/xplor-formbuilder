<template>
  <BBForm @submit.prevent>
    <div v-for="field in fields" :key="field.order">
      <hr v-if="field.type === 'divider'" />
      <BBFormItem
        v-if="field.type !== 'divider'"
        :class="{
          'color-field': field.type === 'color',
          'image-field': field.type === 'image',
        }"
      >
        <label>{{ field.label }}</label>

        <ApolloInput
          type="number"
          :model-value="formFields[field.key]"
          :placeholder="field.placeholder"
          v-if="field.type === 'number'"
          style="width: 100%"
          @update:model-value="onFieldInput(field, $event)"
          @change="onFieldCommit(field, $event)"
          :error="fieldErrors[field.key]"
        />

        <ApolloInput
          type="text"
          :model-value="formFields[field.key]"
          :placeholder="field.placeholder"
          v-if="field.type === 'text'"
          style="width: 100%"
          @update:model-value="onFieldInput(field, $event)"
          @change="onFieldCommit(field, $event)"
          :error="fieldErrors[field.key]"
        />

        <ApolloInput
          multiline
          :model-value="formFields[field.key]"
          :placeholder="field.placeholder"
          v-if="field.type === 'long-text'"
          style="width: 100%"
          @update:model-value="onFieldInput(field, $event)"
          @change="onFieldCommit(field, $event)"
          :error="fieldErrors[field.key]"
        />

        <LandingPageFontSelect
          v-if="field.type === 'font-family'"
          :model-value="formFields[field.key]"
          :placeholder="field.placeholder"
          :error="fieldErrors[field.key]"
          @update:model-value="onFieldInput(field, $event)"
          @change="onFieldCommit(field, $event)"
          @preview="onFontPreview"
        />

        <div v-if="field.type === 'image'" class="image-field-actions">
          <ApolloInputFile
            accept="image/*"
            :data="{ key: field.key }"
            :hide-file-names="true"
            :http-request="onUpload"
            @change="$emit('validate', formFields[field.key], field)"
            :error="fieldErrors[field.key]"
          >
            <ApolloButton size="sm" variant="secondary">Change Image</ApolloButton>
          </ApolloInputFile>
          <ApolloButton
            v-if="formFields[field.key]"
            size="sm"
            variant="secondary"
            @click="clearImage(field)"
          >
            Remove
          </ApolloButton>
        </div>

        <div v-if="field.type === 'color'">
          <ApolloInputColor
            size="small"
            show-alpha
            :model-value="formFields[field.key]"
            @update:model-value="onFieldInput(field, $event)"
            @change="onFieldCommit(field, $event)"
            :error="fieldErrors[field.key]"
          />
        </div>
        <div v-if="field.helper" class="display-caption subdued">
          {{ field.helper }}
        </div>
      </BBFormItem>
    </div>
  </BBForm>
</template>
<script>
import LandingPageFontSelect from '@/components/CheckoutFlows/LandingPageFontSelect.vue';
import { coalesceKeyForChromeField } from '@/utils/landingPageDesignHistory';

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
    fieldValue(field, raw) {
      if (field.type === 'number') {
        const parsed = Number(raw);
        return Number.isNaN(parsed) ? raw : parsed;
      }
      return raw;
    },
    onFieldInput(field, raw) {
      const value = this.fieldValue(field, raw);
      this.$emit('update-field', {
        key: field.key,
        value,
        coalesceKey: coalesceKeyForChromeField(field.type, field.key),
      });
    },
    onFieldCommit(field) {
      this.$emit('end-history-gesture');
      this.$emit('validate', this.formFields[field.key], field);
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
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  gap: 0.5rem;
  width: auto;
}

.image-field-actions :deep(xpl-input),
.image-field-actions :deep(.xpl-input) {
  display: inline-flex;
  width: auto;
  max-width: none;
}
</style>
