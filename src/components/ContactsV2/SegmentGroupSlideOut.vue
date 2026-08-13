<template>
  <div>
    <ApolloSlideOut
      :is-open="modelValue"
      :show-footer="true"
      :backdrop="true"
      @isOpenChange="handleIsOpenChange"
    >
      <template #title>
        <slot name="title">Move to a Segment Group </slot>
      </template>
      <template #subtitle>
        <slot name="subtitle"> Frequent Annual Members Nurture </slot>
      </template>
      <template #content>
        <ApolloRadioGroup
          :choices="choices"
          v-model="selectedGroupID"
          name="singleSelect"
          :disabled="isSubmitting"
          @input="handleSingleSelectChange"
        />
      </template>
      <template #primary>
        <ApolloButton
          @click="handleMove"
          :disabled="isSubmitting || !selectedGroupID || !props.selectedSegment"
          :loading="isSubmitting"
          >Move
        </ApolloButton>
      </template>
      <template #secondary>
        <ApolloButton
          variant="secondary"
          :disabled="isSubmitting"
          @click="() => handleIsOpenChange(false)"
          >Cancel
        </ApolloButton>
      </template>
    </ApolloSlideOut>
  </div>
</template>
<script setup>
import { ref, watch } from 'vue';
import { linkListToGroup } from '@/api';
import store from '@/store';
import { useToast } from '@/utils/useToast';
import ApolloButton from '../lib/ApolloButton.vue';
import ApolloRadioGroup from '../lib/ApolloRadioGroup.vue';
import ApolloSlideOut from '../lib/ApolloSlideOut.vue';

const SYNCED_MOVE_TO_GROUP_NOTICE =
  'This segment is synced. Moving it into this group will also update the synced child accounts.';

const emit = defineEmits(['input', 'update:modelValue', 'add_to_group']);

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  listGroups: {
    type: Array,
    default: () => [],
  },
  selectedSegment: {
    type: Object,
    default: () => null,
  },
});

const selectedGroup = ref(null);
const selectedGroupID = ref(null);
const isSubmitting = ref(false);
const isClosedByMoveButton = ref(false);
const hasEmittedCloseEvent = ref(false);
const { addToast } = useToast();
const choices = ref([]);

// Function to update choices from listGroups
const updateChoices = () => {
  choices.value = props.listGroups.map((group) => {
    return {
      label: group.name,
      value: group.id,
    };
  });
};

watch(() => props.listGroups, updateChoices, { immediate: true });
const handleSingleSelectChange = (selected) => {
  if (isSubmitting.value) {
    return;
  }

  let getGroup = props.listGroups.find((group) => group.id === selected);
  selectedGroup.value = getGroup;
};

const shouldSyncAssignmentToChildren = () => {
  if (!store.getters.featureFlags.selectiveHqSegmentSync) {
    return false;
  }

  if (!props.selectedSegment || !selectedGroup.value) {
    return false;
  }

  return Number(props.selectedSegment.number_of_synced_child_segments) > 0;
};

const shouldShowSyncedMoveNotice = () => {
  return (
    shouldSyncAssignmentToChildren() &&
    Number(selectedGroup.value.synced_child_accounts) > 0
  );
};

const handleMove = () => {
  if (!selectedGroup.value) {
    return;
  }

  if (isSubmitting.value) {
    return;
  }
  if (!props.selectedSegment) {
    addToast({
      variant: 'error',
      title: 'Error',
      caption: 'No segment selected to move',
    });
    return;
  }

  if (shouldShowSyncedMoveNotice()) {
    addToast({
      variant: 'neutral',
      title: SYNCED_MOVE_TO_GROUP_NOTICE,
    });
  }

  isSubmitting.value = true;
  const payload = {
    contact_list_id: props.selectedSegment?.id,
    tag_id: selectedGroup.value?.id,
    ...(shouldSyncAssignmentToChildren() ? { sync_to_children: true } : {}),
  };

  linkListToGroup(payload)
    .then(() => {
      addToast({
        variant: 'success',
        title: 'Segment moved',
        caption: `Segment moved to group`,
      });
      isClosedByMoveButton.value = true;
      isSubmitting.value = false;
      handleIsOpenChange(false);
    })
    .catch((err) => {
      addToast({
        variant: 'error',
        title: 'Failed to move segment',
        caption: err,
      });
    })
    .finally(() => {
      isSubmitting.value = false;
    });
};

// const closeSlideOut = () => {

//   selectedGroup.value = null;
//   selectedGroupID.value = null;
// };

const handleIsOpenChange = (e) => {
  if (!e && isSubmitting.value) {
    return;
  }

  // Emit input and update:modelValue for v-model binding (controls slideout open/close state)
  emit('input', e);
  emit('update:modelValue', e);

  if (e) {
    // Slideout is opening - reset state
    selectedGroup.value = null;
    selectedGroupID.value = null;
    isClosedByMoveButton.value = false;
    hasEmittedCloseEvent.value = false;
  } else {
    // Slideout is closing - emit business logic based on how it was closed (only once)
    if (!hasEmittedCloseEvent.value) {
      hasEmittedCloseEvent.value = true;

      if (isClosedByMoveButton.value) {
        // Closed by move button - emit selected group data
        emit('add_to_group', selectedGroup.value);
      } else {
        // Closed by cancel, backdrop, or other means - emit null
        emit('add_to_group', null);
      }
    }

    // Reset state
    selectedGroup.value = null;
    selectedGroupID.value = null;
    isClosedByMoveButton.value = false;
  }
};
</script>
