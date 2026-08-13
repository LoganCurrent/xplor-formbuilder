/**
 * Infinite Scroll Mixin
 *
 * Provides reusable infinite scroll functionality for dropdowns and lists.
 *
 * Usage:
 * 1. Import and add to component mixins
 * 2. Implement fetchMoreData() method in your component
 * 3. Call setupInfiniteScroll(selector) with your scrollable element selector
 * 4. Call cleanupInfiniteScroll() in beforeUnmount
 *
 */
export default {
  data() {
    return {
      _infiniteScrollEl: null,
      _infiniteScrollHandler: null,
    };
  },
  methods: {
    /**
     * Set up infinite scroll on a scrollable element
     * @param {string} selector - CSS selector for the scrollable element
     */
    setupInfiniteScroll(selector) {
      this.$nextTick(() => {
        const scrollEl = this.$el.querySelector(selector);
        if (scrollEl) {
          this._infiniteScrollEl = scrollEl;
          this._infiniteScrollHandler = this._handleInfiniteScroll.bind(this);
          this._infiniteScrollEl.addEventListener(
            'scroll',
            this._infiniteScrollHandler,
            { passive: true }
          );
        }
      });
    },

    /**
     * Clean up infinite scroll listeners
     */
    cleanupInfiniteScroll() {
      if (this._infiniteScrollEl && this._infiniteScrollHandler) {
        this._infiniteScrollEl.removeEventListener(
          'scroll',
          this._infiniteScrollHandler
        );
        this._infiniteScrollEl = null;
        this._infiniteScrollHandler = null;
      }
    },

    /**
     * Internal scroll handler
     * @private
     */
    _handleInfiniteScroll(event) {
      // Check if component has required properties
      if (
        typeof this.hasMorePages === 'undefined' ||
        typeof this.loadingMore === 'undefined'
      ) {
        console.warn(
          'infiniteScrollMixin: Component must have hasMorePages and loadingMore data properties'
        );
        return;
      }

      if (!this.hasMorePages || this.loadingMore) return;

      const { scrollTop, scrollHeight, clientHeight } = event.target;
      const threshold = 50; // pixels from bottom

      // Load more when near the end
      if (scrollTop + clientHeight >= scrollHeight - threshold) {
        if (typeof this.fetchMoreData === 'function') {
          this.fetchMoreData();
        } else {
          console.warn(
            'infiniteScrollMixin: Component must implement fetchMoreData() method'
          );
        }
      }
    },
  },
};
