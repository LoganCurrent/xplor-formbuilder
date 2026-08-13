import { computed, ref, watch } from 'vue';

export function useInfiniteScroll(data, options = {}) {
  const {
    itemsPerPage = 10,
    scrollThreshold = 50,
    loadingDelay = 300,
  } = options;

  const currentPage = ref(1);
  const isLoadingMore = ref(false);
  const scrollContainer = ref(null);

  const displayedData = computed(() => {
    const endIndex = currentPage.value * itemsPerPage;
    return data.value.slice(0, endIndex);
  });

  const hasMoreData = computed(() => {
    return displayedData.value.length < data.value.length;
  });

  const handleScroll = (event) => {
    const { scrollTop, scrollHeight, clientHeight } = event.target;

    if (
      scrollHeight - scrollTop - clientHeight < scrollThreshold &&
      !isLoadingMore.value &&
      hasMoreData.value
    ) {
      loadMore();
    }
  };

  const loadMore = () => {
    if (isLoadingMore.value || !hasMoreData.value) return;

    isLoadingMore.value = true;

    // Simulate loading delay for better UX
    setTimeout(() => {
      currentPage.value++;
      isLoadingMore.value = false;
    }, loadingDelay);
  };

  const resetPagination = () => {
    currentPage.value = 1;
    isLoadingMore.value = false;
  };

  // Reset pagination when data changes
  watch(
    data,
    () => {
      resetPagination();
    },
    { immediate: true }
  );

  return {
    currentPage,
    isLoadingMore,
    scrollContainer,

    displayedData,
    hasMoreData,

    handleScroll,
    loadMore,
    resetPagination,
  };
}
