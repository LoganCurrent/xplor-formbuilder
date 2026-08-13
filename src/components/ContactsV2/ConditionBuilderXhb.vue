<template>
  <div
    data-testid="condition-builder-xhb"
    class="condition-builder-xhb-container"
    v-loading="isLoading"
  >
    <div v-if="loadError" class="error-message">
      <p>Failed to load horizontal condition builder.</p>
      <p class="error-details">{{ loadError }}</p>
    </div>

    <!-- XHB Web Component will be mounted here -->
    <div ref="xhbContainer" class="xhb-mount-point"></div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { inject } from 'vue';
import { useRoute, useRouter } from '@/utils/vue3-upgrade';
import { updateSegmentConditions, validateRules } from '@/api/uia-segments.api';
import SegmentActions from './SegmentActions.enum';
import { loadHorizontalBuilder } from '@/utils/load-horizontal-builder';
import { brandbotBridgeConditionsAdapter } from '@/adapters/brandbot-bridge-conditions.adapter';
import {
  toBrandbotSegmentRules,
  toXhbSegmentRules,
} from '@/utils/condition-rule-mapper';
import store from '@/store';
import type { ConditionsApiTransport } from '@xplortech/xhb-embed';

declare global {
  interface Window {
    XcsHorizontalBuilder?: {
      setConditionsApiTransport: (
        transport: ConditionsApiTransport | null
      ) => void;
      getConditionsApiTransport: () => ConditionsApiTransport | null;
      register: () => void;
    };
  }
}

interface SegmentRule {
  uid?: string;
  condition?: Record<string, unknown> | null;
}

interface Segment {
  id: string;
  uuid: string;
  rule?: SegmentRule[];
  name?: string;
  description?: string | null;
  builder_version?: string | null;
  metadata?: Record<string, unknown> | null;
}

const props = defineProps<{
  segment: Segment;
}>();

const emit = defineEmits(['update:actions', 'refreshSegment']);

const xhbContainer = ref<HTMLDivElement | null>(null);
const isLoading = ref(true);
const isUpdating = ref(false);
const loadError = ref<string | null>(null);
const xhbElement = ref<any>(null);
const isMounted = ref(false);
const hasUnsavedChanges = ref(false);
const latestRules = ref<SegmentRule[]>([]);

const { addToast } = inject('toastService') as any;
const router = useRouter();
const route = useRoute();

const setAction = (action: string) =>
  router.push({ query: { ...route.query, action } });

function getAccountId(): string {
  const metadata = JSON.parse(store.getters.contextAccount.metadata);
  return metadata.internal_account_id;
}

/**
 * Register BrandBot bridge as XHB's conditions API transport so the builder
 * can load conditions without a Cognito token (embedded + custom transport).
 */
function initializeTransportBridge(): boolean {
  const xhb = window.XcsHorizontalBuilder;
  if (!xhb?.setConditionsApiTransport) {
    return false;
  }

  xhb.setConditionsApiTransport(brandbotBridgeConditionsAdapter);
  return true;
}

/**
 * Initializes the XHB web component and mounts it to the container.
 */
async function initializeXhb() {
  isLoading.value = true;
  loadError.value = null;

  try {
    // Load the XHB script from CDN
    await loadHorizontalBuilder();

    // Check if component was unmounted during load
    if (!isMounted.value) return;

    // Initialize transport bridge (before creating element)
    const transportRegistered = initializeTransportBridge();
    if (!transportRegistered) {
      throw new Error(
        'XHB transport API unavailable. Ensure the horizontal builder script loaded correctly.'
      );
    }

    // Wait for custom element to be defined (with timeout)
    if (customElements && !customElements.get('xcs-horizontal-builder')) {
      let timeoutId: ReturnType<typeof setTimeout>;
      try {
        await Promise.race([
          customElements.whenDefined('xcs-horizontal-builder'),
          new Promise((_, reject) => {
            timeoutId = setTimeout(
              () => reject(new Error('Custom element definition timeout')),
              10000
            );
          }),
        ]);
        // Clear timeout if customElements.whenDefined won first
        clearTimeout(timeoutId);
      } catch (error) {
        // Clear timeout on error
        clearTimeout(timeoutId);
        throw error;
      }
    }

    // Check if component was unmounted during custom element registration
    if (!isMounted.value) return;

    // Create and configure the XHB element
    const element = document.createElement(
      'xcs-horizontal-builder'
    ) as HTMLElement & {
      mode: string;
      accountId: string;
      apiTransport: string;
      initialRules?: SegmentRule[];
      showSaveButton?: boolean;
    };

    // Embedded mode skips Cognito token; custom transport uses BrandBot bridge
    element.mode = 'embedded';
    element.accountId = getAccountId();
    element.apiTransport = 'custom';
    element.showSaveButton = false;

    // XHB looks up catalog entries by condition.uuid (= template uuid).
    // Convert BrandBot smart-rule shape → XHB shape for initialRules.
    if (props.segment.rule && props.segment.rule.length > 0) {
      const xhbRules = toXhbSegmentRules(props.segment.rule);
      element.initialRules = xhbRules;
      latestRules.value = xhbRules;
    }

    // Vue CE dispatches both camelCase and kebab-case event names
    element.addEventListener('rulesChange', handleRulesChanged);
    element.addEventListener('rules-change', handleRulesChanged);
    element.addEventListener('validationChange', handleValidationChanged);
    element.addEventListener('validation-change', handleValidationChanged);

    // Mount the element
    if (xhbContainer.value) {
      xhbContainer.value.appendChild(element);
      xhbElement.value = element;
    }

    isLoading.value = false;

    if (latestRules.value.length > 0) {
      updateSaveButtonState(latestRules.value);
    }
  } catch (error) {
    console.error('Failed to initialize XHB:', error);
    loadError.value = error instanceof Error ? error.message : 'Unknown error';
    isLoading.value = false;

    addToast({
      title: 'Failed to load condition builder',
      caption: loadError.value,
      variant: 'error',
    });
  }
}

/**
 * Unwrap Vue custom-element CustomEvent detail (args array).
 */
function unwrapEventDetail(event: Event): any {
  const detail = (event as CustomEvent).detail;
  return Array.isArray(detail) ? detail[0] : detail;
}

function toSegmentRules(payload: unknown): SegmentRule[] {
  if (!Array.isArray(payload)) {
    return [];
  }
  return payload.filter((rule) => rule && typeof rule === 'object');
}

/**
 * Handles rule changes from XHB (UIA condition format).
 */
function handleRulesChanged(event: Event) {
  const rules = toSegmentRules(unwrapEventDetail(event));
  latestRules.value = rules;
  hasUnsavedChanges.value = true;
  updateSaveButtonState(rules);
}

/**
 * Handles validation changes from XHB (embedded mode).
 * Re-evaluate from latest filtered rules — XHB's own flag treats empty draft
 * rows as invalid and would fight rulesChange.
 */
function handleValidationChanged() {
  updateSaveButtonState(latestRules.value);
}

/**
 * Updates the save button state in the parent component.
 * Uses the same UIA validateRules helper as ConditionBuilder.vue.
 * Empty rule lists are invalid (validateRules([]) is vacuously true).
 */
function updateSaveButtonState(rules: SegmentRule[]) {
  let isValid = false;

  try {
    isValid = rules.length > 0 && validateRules(rules as any);
  } catch {
    // validateRules can throw on incomplete/malformed rules; treat as invalid
    isValid = false;
  }

  emit('update:actions', {
    type: SegmentActions.CONDITION_BUILDER,
    isDisabled: !isValid,
    isLoading: isUpdating.value,
    saveCallback: () => saveConditions(rules),
  });
}

/**
 * Saves conditions from XHB after mapping to BrandBot smart-rule API shape.
 */
async function saveConditions(rules: SegmentRule[]) {
  if (isUpdating.value) return;

  let segmentRules;
  try {
    segmentRules = toBrandbotSegmentRules(rules);
  } catch (error) {
    addToast({
      title: 'Failed to save conditions',
      caption:
        error instanceof Error ? error.message : 'Invalid condition payload',
      variant: 'error',
    });
    return;
  }

  if (!segmentRules.length) {
    return;
  }

  isUpdating.value = true;

  try {
    // Persist builder_version so selection keeps the new experience after rules exist.
    await updateSegmentConditions(props.segment.id, segmentRules, {
      builderVersion: 'horizontal',
      segment: props.segment,
    });

    hasUnsavedChanges.value = false;

    addToast({
      title: 'Conditions saved successfully',
      variant: 'success',
    });

    emit('refreshSegment', { waitForBackfill: true });
    setAction(SegmentActions.OVERVIEW);
  } catch (error) {
    console.error('Failed to save conditions:', error);
    addToast({
      title: 'Failed to save conditions',
      caption: error instanceof Error ? error.message : 'Unknown error',
      variant: 'error',
    });
  } finally {
    isUpdating.value = false;
  }
}

/**
 * Cleanup on component unmount.
 */
function cleanup() {
  if (xhbElement.value) {
    xhbElement.value.removeEventListener('rulesChange', handleRulesChanged);
    xhbElement.value.removeEventListener('rules-change', handleRulesChanged);
    xhbElement.value.removeEventListener(
      'validationChange',
      handleValidationChanged
    );
    xhbElement.value.removeEventListener(
      'validation-change',
      handleValidationChanged
    );

    if (xhbContainer.value && xhbContainer.value.contains(xhbElement.value)) {
      xhbContainer.value.removeChild(xhbElement.value);
    }

    xhbElement.value = null;
  }

  // Clear in-flight save state before notifying parent so the isUpdating
  // watcher cannot re-emit a loading/saveCallback update after unmount.
  isUpdating.value = false;

  emit('update:actions', {
    type: SegmentActions.CONDITION_BUILDER,
    isDisabled: true,
    isLoading: false,
    saveCallback: () => {},
  });
}

// Initialize on mount
onMounted(() => {
  isMounted.value = true;
  initializeXhb();

  emit('update:actions', {
    type: SegmentActions.CONDITION_BUILDER,
    isDisabled: true,
    isLoading: false,
    saveCallback: () => {},
  });
});

onUnmounted(() => {
  isMounted.value = false;
  cleanup();
});

watch(isUpdating, (loading) => {
  if (!isMounted.value) return;

  emit('update:actions', {
    type: SegmentActions.CONDITION_BUILDER,
    isLoading: loading,
    saveCallback: () => saveConditions(latestRules.value),
  });
});

watch(
  () => props.segment,
  async (newSegment) => {
    if (hasUnsavedChanges.value) {
      return;
    }

    if (xhbElement.value && newSegment.rule) {
      const xhbRules = toXhbSegmentRules(newSegment.rule);
      xhbElement.value.initialRules = xhbRules;
      latestRules.value = xhbRules;
      updateSaveButtonState(xhbRules);
    }
  }
);
</script>

<style scoped>
.condition-builder-xhb-container {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  min-height: 400px;
}

.xhb-mount-point {
  flex: 1;
  min-height: 400px;
}

.error-message {
  padding: 1rem;
  background-color: var(--xpl-color-red-50);
  border: 1px solid var(--xpl-color-red-200);
  border-radius: 0.5rem;
  color: var(--xpl-color-red-900);
}

.error-details {
  margin-top: 0.5rem;
  font-size: 0.875rem;
  color: var(--xpl-color-red-700);
}
</style>
