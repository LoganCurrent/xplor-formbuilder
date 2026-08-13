<template>
  <ApolloModal
    :isOpen="modelValue"
    size="medium"
    variant="default"
    @modalClosed="closeModal"
  >
    <template #title>
      <div>{{ isDuplicating ? 'Duplicate' : 'Create' }} Segment</div>
    </template>
    <template #body>
      <form @submit.prevent v-loading="isLoading">
        <div>
          <ApolloInput
            label="Segment Name"
            type="text"
            id="name"
            name="name"
            v-model="segmentData.name"
            placeholder="Type segment name here..."
            @blur="v$.name.$touch()"
          />
          <!-- :error="v$.name.$errors[0]?.$message" -->
        </div>
        <div>
          <ApolloInput
            label="Description"
            type="text"
            id="description"
            description="optional"
            name="description"
            v-model="segmentData.description"
            placeholder="Type description here..."
            @blur="v$.description.$touch()"
            @keyup.enter="save"
          />
          <!-- :error="v$.description.$errors[0]?.$message" -->
        </div>
        <div
          class="experience-selector-cards"
          v-if="
            store.getters.featureFlags.enableHorizontalConditionBuilder &&
            !isDuplicating
          "
        >
          <label> Choose your preferred Segment Builder </label>
          <div class="experience-card">
            <img
              src="/static/ClassicSegmentBuilder.svg"
              alt="legacy-experience-img"
            />
            <ApolloRadio
              class="experience-radio"
              name="builder-experience-radio"
              label="Classic Segment Builder"
              description="Access the full set of segmentation options using the original interface. Select this option if you need to use conditions that aren’t yet available in the new experience."
              value="legacy"
              :checked="conditionBuilderExperience === 'legacy'"
              @change="conditionBuilderExperience = $event"
            />
          </div>
          <div class="experience-card">
            <img src="/static/NewSegmentBuilder.svg" alt="new-experience-img" />
            <ApolloRadio
              class="experience-radio"
              name="builder-experience-radio"
              label="New Segment Builder"
              description="Try our redesigned segmentation experience—built for clarity and speed. The new layout makes it easier to read, build, and edit your segments."
              value="horizontal"
              :checked="conditionBuilderExperience === 'horizontal'"
              @change="conditionBuilderExperience = $event"
            />
            <div class="footer-info">
              Early access currently supports
              <a
                href="https://docs.brandbot.com/en/articles/12859603-how-do-i-use-the-new-segment-builder-in-early-access"
                target="_blank"
              >
                limited conditions.
              </a>
            </div>
          </div>
        </div>
      </form>
    </template>
    <template #secondary>
      <ApolloButton
        data-testid="cancel-button"
        variant="secondary"
        @click.stop="closeModal"
      >
        Cancel
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton
        v-if="!props.data"
        @click.stop="save()"
        data-testid="create-button"
        :disabled="
          isLoading || !segmentData.name || segmentData.name.length < 3
        "
      >
        Create
      </ApolloButton>
      <ApolloButton
        v-else
        @click.stop="duplicateSegment(props.data)"
        data-testid="duplicate-button"
        :disabled="
          isLoading || !segmentData.name || segmentData.name.length < 3
        "
      >
        Duplicate
      </ApolloButton>
    </template>
  </ApolloModal>
</template>
<script setup>
import { computed, watch, reactive, ref, onMounted, inject } from 'vue';
import ApolloInput from '../lib/ApolloInput.vue';
import ApolloModal from '../lib/ApolloModal.vue';
import * as api from '@/api';
import { required, minLength, maxLength } from '@vuelidate/validators';
import useVuelidate from '@vuelidate/core';
import ApolloButton from '../lib/ApolloButton.vue';
import { useRouter, useRoute } from '@/utils/vue3-upgrade';
import ApolloRadio from '../lib/ApolloRadio.vue';
import store from '@/store';
import SegmentActions from './SegmentActions.enum';

const router = useRouter();
const route = useRoute();

const props = defineProps(['modelValue', 'data']);
const emit = defineEmits(['input', 'update:modelValue', 'segmentUpserted']);

const segmentData = reactive({ name: null, description: null });
const { addToast } = inject('toastService');
// Validation rules
const rules = computed(() => ({
  name: { required, minLength: minLength(2) },
  description: { maxLength: maxLength(100) },
}));
const v$ = useVuelidate(rules, segmentData);
const isLoading = ref(false);
const groupId = computed(() => route.query.group || null);
const conditionBuilderExperience = ref('legacy');
const isDuplicating = computed(() => !!props.data);

watch(
  () => props.data,
  () => {
    segmentData.name = props.data ? `${props.data.name} - Copy` : null;
    segmentData.description = props.data ? props.data.description : null;
  }
);
onMounted(() => {
  segmentData.name = props.data ? `${props.data.name} - Copy` : null;
  segmentData.description = props.data ? props.data.description : null;
});

const closeModal = () => {
  emit('input', false);
  emit('update:modelValue', false);
};

const save = async () => {
  const payload = {
    ...segmentData,
    group: groupId.value,
  };
  if (conditionBuilderExperience.value === 'horizontal') {
    payload.builder_version = 'horizontal';
  }
  try {
    isLoading.value = true;
    const response = await api.addContactList(payload);
    emit('segmentUpserted', true);
    closeModal();
    const route = {
      path: `/contacts/lists/${response.contact_list.uuid}`,
    };
    if (groupId.value) {
      route.query = {
        group: groupId.value,
      };
    }
    router.push(route);
    addToast({
      caption: response.message,
      variant: 'success',
    });
  } catch (err) {
    addToast({
      variant: 'warning',
      title: err,
      caption: 'Failed to create segment',
    });
  } finally {
    isLoading.value = false;
  }
};

const duplicateSegment = async (segment) => {
  try {
    isLoading.value = true;

    const response = await api.copyContactList(segment.uuid, {
      name: segmentData.name,
      description: segmentData.description,
      group: groupId.value,
    });

    const newSegmentUuid = response.contact_list_new.uuid;
    addToast({
      caption: response.message,
      variant: 'success',
    });

    closeModal();

    // Navigate to the new segment's edit page
    const route = {
      path: `/contacts/lists/${newSegmentUuid}`,
    };

    if (
      store.getters.featureFlags.enableHorizontalConditionBuilder &&
      response.contact_list_new.metadata?.builder_version === 'horizontal'
    ) {
      route.query = { action: SegmentActions.CONDITION_BUILDER };
    }

    if (groupId.value) {
      route.query = {
        ...route.query,
        group: groupId.value,
      };
    }

    router.push(route);
  } catch (err) {
    addToast({
      caption: err,
      variant: 'warning',
    });
  } finally {
    isLoading.value = false;
  }
};
</script>
<style scoped>
:deep .xpl-input-label > small {
  float: right;
}

form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.experience-selector-cards {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1rem;

  label {
    width: 100%;
  }
  .experience-card {
    border: 1px solid var(--xpl-color-gray-400);
    overflow: hidden;
    border-radius: 6px;
    flex: 1;

    .footer-info {
      font-size: 0.625rem;
      margin: 0rem 1rem 1rem 3rem;
    }
  }

  .experience-radio {
    margin: 1rem;
  }
}
</style>
