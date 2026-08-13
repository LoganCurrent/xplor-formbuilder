<template>
  <ApolloModal :is-open="isOpen" size="md" @modalClosed="closeModal">
    <template #title>
      <div class="modal-title">
        <xpl-icon :size="24" icon="tag" class="tag-icon" />
        Tag Management
      </div>
    </template>

    <template #body>
      <div class="tag-management-body">
        <div class="description-text">
          <span v-if="action === 'tag'">
            Choose the tags you wish to add to the selected
            {{ selectedCount.toLocaleString() }} contact{{
              selectedCount === 1 ? '' : 's'
            }}
          </span>
          <span v-else>
            Choose the tags you wish to remove from the selected
            {{ selectedCount.toLocaleString() }} contact{{
              selectedCount === 1 ? '' : 's'
            }}
          </span>
        </div>

        <div
          class="select-container"
          :class="{ 'dropdown-open': isDropdownOpen }"
        >
          <div v-if="isFetchingTags" class="loading-indicator">
            <ApolloIcon icon="loader-4" /> &nbsp; Loading tags...
          </div>

          <ApolloFilterableSelect
            v-else
            :model-value="selectedTagValues"
            :choices="tagChoices"
            placeholder="Search or create tags"
            value-key="id"
            mode="multi"
            :creatable="action === 'tag'"
            create-label="Create tag"
            :search-threshold="0"
            @input="handleTagSelection"
            @visible-change="handleDropdownVisibility"
            @create="createTag"
          />
        </div>
      </div>
    </template>

    <template #secondary>
      <ApolloButton variant="secondary" @click="closeModal">
        Cancel
      </ApolloButton>
    </template>

    <template #primary>
      <ApolloButton
        type="primary"
        :disabled="!selectedTags.length || isLoading"
        @click="save"
      >
        <span v-if="isLoading">
          <BBLoader width="16px" height="16px" />
        </span>
        <span v-else>
          {{ action === 'tag' ? 'Add Tags' : 'Remove Tags' }}
        </span>
      </ApolloButton>
    </template>
  </ApolloModal>
</template>

<script setup>
import {
  addContactCustomTagMass,
  addCustomTag,
  getCustomTags,
} from '@/api/contacts.api';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloFilterableSelect from '@/components/lib/ApolloFilterableSelect.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import ApolloModal from '@/components/lib/ApolloModal.vue';
import { captureException } from '@sentry/vue';
import { computed, inject, onMounted, ref } from 'vue';

const props = defineProps({
  isOpen: {
    type: Boolean,
    required: true,
  },
  action: {
    type: String,
    required: true,
    validator: (value) => ['tag', 'untag'].includes(value),
  },
  contactIds: {
    type: Array,
    required: true,
  },
  allContacts: {
    type: Boolean,
    default: false,
  },
  /** Total contacts in the current list when the user chose "select all" (not just IDs on this page). */
  totalContacts: {
    type: Number,
    default: 0,
  },
  contactListId: {
    type: [String, Number],
    default: null,
  },
});

const emit = defineEmits(['close', 'success']);

const { addToast } = inject('toastService');
const selectedTags = ref([]);
const tags = ref([]);
const isLoading = ref(false);
const isFetchingTags = ref(false);
const isDropdownOpen = ref(false);

const selectedCount = computed(() =>
  props.allContacts ? props.totalContacts : props.contactIds.length
);

// Transforming tags to ApolloFilterableSelect choices format
const tagChoices = computed(() =>
  tags.value.map((tag) => ({
    label: tag.name,
    value: tag,
  }))
);

// Get selected tag values for ApolloFilterableSelect
const selectedTagValues = computed(() => selectedTags.value.map((tag) => tag));

// Handle tag selection from ApolloFilterableSelect
const handleTagSelection = (newValues) => {
  selectedTags.value = newValues || [];
};

// Handle dropdown visibility change
const handleDropdownVisibility = (isOpen) => {
  isDropdownOpen.value = isOpen;
};

const fetchTags = async () => {
  isFetchingTags.value = true;
  try {
    const response = await getCustomTags();
    tags.value = response.tags || [];
  } catch (err) {
    addToast({
      title: 'Error Fetching Tags',
      caption: err,
      variant: 'warning',
    });
  } finally {
    isFetchingTags.value = false;
  }
};

onMounted(fetchTags);

const createTag = async (tagName) => {
  if (!tagName || !tagName.trim()) return;

  const createdTagName = tagName.trim();
  const tagExists = tags.value.some(
    (tag) => tag.name.toLowerCase() === createdTagName.toLowerCase()
  );
  if (tagExists) {
    addToast({
      title: 'Tag Already Exists',
      caption: `A tag named "${createdTagName}" already exists. Please choose a different name.`,
      variant: 'warning',
    });
    return;
  }

  try {
    const response = await addCustomTag({
      type: 'brandbot',
      name: createdTagName,
    });
    const newTag = response.tag;
    tags.value.push(newTag);
    selectedTags.value.push(newTag);
    addToast({
      title: 'Tag Created',
      caption: `Tag "${createdTagName}" has been created and selected.`,
      variant: 'success',
    });
  } catch (err) {
    captureException(err, {
      tags: {
        feature: 'all-contacts',
        flow: 'tag-create',
      },
    });
    addToast({
      title: 'Error Creating Tag',
      caption: err,
      variant: 'warning',
    });
  }
};

const save = async () => {
  if (!selectedTags.value.length) return;

  isLoading.value = true;

  try {
    const response = await addContactCustomTagMass({
      action: props.action,
      contactListId: props.contactListId,
      allContacts: props.allContacts,
      contactIds: props.contactIds,
      tagIds: selectedTags.value.map((t) => t.id),
    });

    addToast({
      title: 'Tags Updated for the selected contacts',
      caption: response.message,
      variant: 'success',
    });

    emit('success', {
      message: response.message,
      selectedTags: selectedTags.value,
    });

    closeModal();
  } catch (err) {
    captureException(err, {
      tags: {
        feature: 'all-contacts',
        flow: 'tag-mass-update',
      },
      extra: {
        action: props.action,
        allContacts: props.allContacts,
      },
    });
    addToast({
      title: 'Error Saving Tags',
      caption: err,
      variant: 'warning',
    });
  } finally {
    isLoading.value = false;
  }
};

const closeModal = () => {
  selectedTags.value = [];
  isDropdownOpen.value = false;
  emit('close');
};
</script>

<style scoped>
.modal-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.tag-icon {
  color: #6923f4;
}

.tag-management-body {
  padding: 0.5rem 0;
}

.description-text {
  color: #374151;
  font-size: 0.875rem;
  margin-bottom: 1.5rem;
  line-height: 1.5;
}

.loading-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  color: #6b7280;
  font-size: 0.875rem;
}

:deep(.xpl-modal__dialog) {
  width: 37.5rem !important;
}

.select-container {
  position: relative;
}

.select-container.dropdown-open {
  padding-bottom: 13rem;
}

:deep(.xpl-dropdown) {
  position: absolute !important;
  top: 100% !important;
  left: 0 !important;
  width: 100% !important;
  z-index: 10;
  margin-top: 4px;
}

:deep(.xpl-dropdown-list) {
  max-height: 11rem !important;
  overflow-y: auto !important;
}

:deep(.dropdown-content) {
  max-height: 11rem !important;
  overflow-y: auto !important;
}

/* ApolloFilterableSelect styling to match the design */
:deep(.apollo-filterable-select) {
  width: 100%;
}

:deep(.selected-tags) {
  max-height: 4rem;
  overflow-y: auto;
}

:deep(.selected-tag) {
  background: #6923f4;
  color: white;
  font-size: 0.75rem;
  border-radius: 4px;
}

:deep(.selected-tag .tag-remove) {
  color: rgba(255, 255, 255, 0.8);
}

:deep(.selected-tag .tag-remove:hover) {
  color: white;
  background-color: rgba(255, 255, 255, 0.2);
}

:deep(.option-checkbox.checked) {
  background-color: #6923f4;
  border-color: #6923f4;
}
</style>
