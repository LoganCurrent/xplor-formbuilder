<template>
  <ApolloModal
    :is-open="new_merge_tag"
    @modalClosed="handleCancel"
    size="large"
    id="merge_tag_dialog"
  >
    <template #title>Add Merge Tag</template>
    <template #body>
      <div id="auto-campaign-form" :key="new_merge_tag">
        <div class="xpl-form-item" v-if="tab && tab === 'franchise'">
          <span class="franchise-label"
            >Creating an HQ merge tag will create the tag in all child
            accounts.</span
          >
        </div>
        <div class="xpl-form-item">
          <ApolloRadioGroup
            v-if="new_merge_tag"
            :choices="mergeTypeChoices"
            :model-value="mergeType"
            name="new-merge-tag-radio-group"
            :styled="false"
            @input="(val) => handleMergeTagTypeChange(val)"
          />
        </div>
        <div class="xpl-form-item">
          <ApolloInput
            label="Name"
            v-model="label"
            placeholder="Label"
            @input="(input) => (label = input)"
          />
        </div>
        <div class="xpl-form-item">
          <ApolloInput
            label="Content"
            v-model="value"
            placeholder="Value"
            @input="(input) => (value = input)"
          />
        </div>
        <div class="xpl-form-item">
          <ApolloInput
            label="Identifier"
            :model-value="identifier"
            placeholder="Identifier"
            description="This is how it will appear when creating emails"
            @input="onIdentifierInput"
          />
        </div>
      </div>
    </template>
    <template #secondary>
      <ApolloButton
        id="merge_tag_cancel_button"
        @click.prevent="handleCancel"
        variant="secondary"
      >
        Cancel
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton
        id="merge_tag_create_button"
        @click.prevent="handleConfirm"
        variant="primary"
        :disabled="isSaveDisabled"
      >
        Save
      </ApolloButton>
    </template>
  </ApolloModal>
</template>
<script>
import ApolloModal from '@/components/lib/ApolloModal.vue';
import ApolloInput from '@/components/lib/ApolloInput.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloRadioGroup from '@/components/lib/ApolloRadioGroup.vue';

export default {
  components: {
    ApolloModal,
    ApolloInput,
    ApolloButton,
    ApolloRadioGroup,
  },
  data() {
    return {
      new_merge_tag: false,
      isChecked: false,
      identifier: null,
      label: null,
      value: null,
      mergeType: 'text',
      identifierManuallySet: false,
      mergeTypeChoices: [
        { label: 'Text', value: 'text' },
        { label: 'URL', value: 'url' },
      ],
    };
  },
  props: ['tab'],
  emits: ['createMergeTag'],
  computed: {
    isSaveDisabled() {
      const hasChoice = !!this.mergeType;
      const hasLabel = !!this.label && this.label.trim().length > 0;
      const hasIdentifier =
        !!this.identifier && this.identifier.trim().length > 0;
      return !(hasChoice && hasLabel && hasIdentifier);
    },
  },
  watch: {
    label(newValue) {
      if (!this.identifierManuallySet) {
        this.identifier = this.formatIdentifier(newValue);
      }
    },
    identifier(newValue) {
      if (newValue === '') {
        this.identifierManuallySet = false;
      }
    },
  },
  methods: {
    formatIdentifier(value) {
      return value?.toLowerCase().replace(/\s+/g, '_');
    },
    onIdentifierInput(input) {
      this.identifier = input;
      const generated = this.formatIdentifier(this.label);
      this.identifierManuallySet = input !== '' && input !== generated;
    },
    openModal() {
      this.isChecked = false;
      this.mergeType = 'text';
      this.identifier = null;
      this.label = null;
      this.value = null;
      this.identifierManuallySet = false;
      this.new_merge_tag = true;
    },
    handleCancel() {
      this.identifier = null;
      this.label = null;
      this.value = null;
      this.mergeType = 'text';
      this.identifierManuallySet = false;
      this.new_merge_tag = false;
    },
    handleConfirm() {
      this.$emit('createMergeTag', {
        identifier: this.identifier,
        label: this.label,
        value: this.value,
        type: this.mergeType,
      });
      this.identifier = null;
      this.label = null;
      this.value = null;
      this.mergeType = 'text';
      this.identifierManuallySet = false;
      this.new_merge_tag = false;
    },
    handleMergeTagTypeChange(newValue) {
      this.mergeType = newValue;
    },
  },
};
</script>

<style lang="scss" scoped>
::v-deep(.new-merge-tag-radio-group) {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.add-merge-tag-label {
  margin-bottom: 0px;
}
.identifier-text {
  height: 5px;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  font-size: 12px;
}
.franchise-label {
  font-weight: 500;
  background: #f3febb;
  color: black;
  padding: 5px 10px;
  border-radius: 6px;
}
</style>
