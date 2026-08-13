<template>
  <ApolloModal :is-open="isOpen" size="md" @modalClosed="onCancel">
    <template #title>
      <div class="modal-title">
        <xpl-icon :size="24" icon="tag" class="tag-icon"></xpl-icon>
        Tag Management
      </div>
    </template>

    <template #body>
      <div class="tag-management-body">
        <div class="description-text">
          <span v-if="action === 'tag'">
            Choose the tags you wish to <strong>add</strong> to the selected
            {{ selectedCount }} contact{{ selectedCount === 1 ? '' : 's' }}
          </span>
          <span v-if="action === 'untag'">
            Choose the tags you wish to <strong>remove from</strong> the
            selected {{ selectedCount }} contact{{
              selectedCount === 1 ? '' : 's'
            }}
          </span>
        </div>
        <div class="multiselect-container" :class="{ open: isDropdownOpen }">
          <div v-if="isFetchingTags" class="loading-indicator">
            <BBLoader width="16px" height="16px" /> Loading tags...
          </div>
          <ApolloFilterableSelect
            v-else
            v-model="selected_tags"
            :choices="tagChoices"
            placeholder="Search tags"
            value-key="id"
            mode="multi"
            :creatable="action === 'tag'"
            create-label="Create tag"
            @create="createTag"
            @visible-change="isDropdownOpen = $event"
          />
        </div>
      </div>
    </template>

    <template #secondary>
      <ApolloButton type="secondary" @click="onCancel">Cancel</ApolloButton>
    </template>

    <template #primary>
      <ApolloButton
        type="primary"
        @click="onConfirm"
        :disabled="!selected_tags.length || isLoading"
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
import { ref, computed, onMounted } from 'vue';
import * as api from '@/api';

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
  selectedCount: {
    type: Number,
    default: 0,
  },
  contacts: {
    type: Array,
    required: true,
  },
  allContacts: {
    type: Boolean,
    default: false,
  },
  contactListId: {
    type: [String, Number],
    required: true,
  },
});

const emit = defineEmits(['confirmTag', 'cancelTag']);

const selected_tags = ref([]);
const tags = ref([]);
const isLoading = ref(false);
const isFetchingTags = ref(false);
const isDropdownOpen = ref(false);

const tagChoices = computed(() =>
  tags.value.map((t) => ({ label: t.name, value: t }))
);

onMounted(() => {
  fetchTags();
});

const fetchTags = async () => {
  isFetchingTags.value = true;
  try {
    const response = await api.getCustomTags();
    tags.value = response.tags;
  } catch (err) {
    console.error('Error fetching tags:', err);
  } finally {
    isFetchingTags.value = false;
  }
};

const createTag = async (tagName) => {
  if (props.action === 'untag') {
    return;
  }

  const payload = {
    type: 'brandbot',
    name: tagName,
    id: Math.floor(Math.random() * 10000000),
  };

  try {
    const response = await api.addCustomTag(payload);
    selected_tags.value.push(response.tag);
    tags.value.push(response.tag);
  } catch (err) {
    console.error('Error creating tag:', err);
  }
};

const onConfirm = async () => {
  if (!selected_tags.value.length) return;

  isLoading.value = true;

  const payload = {
    action: props.action,
    contact_list_id: props.contactListId,
    all_contacts: props.allContacts,
    contact_ids: props.contacts.map((c) => c.id),
    tag_ids: selected_tags.value.map((t) => t.id),
  };

  try {
    const response = await api.addContactCustomTagMass(payload);
    emit('confirmTag', {
      message: response.message,
      selectedTags: selected_tags.value,
    });
  } catch (err) {
    emit('confirmTag', {
      error: err,
    });
  } finally {
    isLoading.value = false;
  }
};

const onCancel = () => {
  emit('cancelTag');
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

.multiselect-container {
  transition: height 0.3s;
  height: 5rem;
  overflow-y: auto;
}

.multiselect-container.open {
  height: 17rem;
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
  transition: min-height 0.3s;
}

:deep(.xpl-modal__body) {
  overflow: visible !important;
}
</style>
