import { computed, inject, provide, reactive, unref } from 'vue';

export const SEGMENT_OVERVIEW_LOADING_KEY = Symbol('segmentOverviewLoading');

function createLoadingContext(externalLoadingSources = []) {
  const loadingState = reactive({ count: 0 });

  const startLoading = () => {
    loadingState.count += 1;
  };

  const stopLoading = () => {
    if (loadingState.count > 0) {
      loadingState.count -= 1;
    }
  };

  const withLoading = async (fn) => {
    startLoading();
    try {
      return await fn();
    } finally {
      stopLoading();
    }
  };

  const isExternallyLoading = computed(() =>
    externalLoadingSources.some((source) => unref(source))
  );

  const isLoading = computed(
    () => isExternallyLoading.value || loadingState.count > 0
  );

  return {
    isLoading,
    startLoading,
    stopLoading,
    withLoading,
  };
}

/**
 * Provides a shared loading state for SegmentOverview child components.
 * When any child registers loading, all consumers see isLoading as true.
 */
export function provideSegmentOverviewLoading(externalLoadingSources = []) {
  const context = createLoadingContext(externalLoadingSources);
  provide(SEGMENT_OVERVIEW_LOADING_KEY, context);
  return context;
}

export function useSegmentOverviewLoading() {
  const context = inject(SEGMENT_OVERVIEW_LOADING_KEY, null);
  return context ?? createLoadingContext();
}
