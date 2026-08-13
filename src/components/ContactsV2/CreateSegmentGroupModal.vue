<template>
  <ApolloModal
    :isOpen="modelValue"
    size="medium"
    variant="default"
    @modalClosed="closeModal"
  >
    <template #title>
      <div>
        <span data-test-id="header-title">New Segment Group</span>
      </div>
    </template>
    <template #body>
      <form @submit.prevent>
        <div>
          <ApolloInput
            v-model="name"
            @keyup.enter="save"
            placeholder="Enter name here"
            id="name"
          />
        </div>
        <div class="sync-to-all-child-accounts" v-if="store.getters.isHQ">
          <ApolloCheckbox
            label="Sync to all Child Accounts"
            type="checkbox"
            id="sync_to_all_child_accounts"
            v-model="sync_to_children"
          />
        </div>
      </form>
    </template>
    <template #secondary>
      <ApolloButton
        data-testid="group-cancel-button"
        variant="secondary"
        @click.stop="closeModal"
      >
        Cancel
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton
        @click.stop="save()"
        :disabled="!name.length"
        data-testid="group-create-button"
      >
        Create
      </ApolloButton>
    </template>
  </ApolloModal>
</template>
<script setup>
import * as api from '@/api';
import { ref, inject } from 'vue';
import store from '@/store';
import ApolloModal from '../lib/ApolloModal.vue';
import ApolloInput from '../lib/ApolloInput.vue';
import ApolloButton from '../lib/ApolloButton.vue';
import ApolloCheckbox from '../lib/ApolloCheckbox.vue';

const props = defineProps(['modelValue', 'contactListId', 'listGroups']);
const emit = defineEmits(['input', 'update:modelValue', 'segmentGroupAdded']);

const closeModal = () => {
  emit('input', false);
  emit('update:modelValue', false);
};
const { addToast } = inject('toastService');
const name = ref('');
const sync_to_children = ref(false);

const save = async () => {
  if (!name.value.length) {
    return;
  }
  if (name.value.length > 75) {
    addToast({
      caption: 'Name must be less than 75 characters',
      variant: 'warning',
    });
    return;
  }
  if (props.listGroups.some((group) => group.name === name.value)) {
    addToast({
      caption: 'This name is already in use for another segment group',
      variant: 'warning',
    });
    return;
  }
  const payload = {
    name: name.value,
    sync_to_children: sync_to_children.value,
  };
  try {
    const rsp = await api.newListGroup(payload);
    addToast({
      caption: rsp.message,
      variant: 'success',
    });
    let createdId = null;
    if (rsp && rsp.list_group && rsp.list_group.id !== undefined) {
      createdId = rsp.list_group.id;
    } else if (rsp && rsp.id !== undefined) {
      createdId = rsp.id;
    } else if (rsp && rsp.data && rsp.data.id !== undefined) {
      createdId = rsp.data.id;
    }
    emit('segmentGroupAdded', { id: createdId, name: name.value });
    closeModal();
  } catch (err) {
    addToast({
      caption: err,
      variant: 'warning',
    });
  }
};
</script>
<style scoped>
.sync-to-all-child-accounts {
  margin-top: 1rem;
}
</style>
