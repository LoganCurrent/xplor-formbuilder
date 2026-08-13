import * as api from '@/api';

// Shared module-level cache (persists until page reload)
const metricsCache = {};
const pendingRequests = {};

export const EmailMetricsService = {
  /**
   * Get email metrics with memory caching
   * @param {string} uuid - Email UUID
   * @returns {Promise<object>} - Metrics data
   */
  async getMetrics(uuid) {
    // Return from cache if available
    if (metricsCache[uuid]) {
      return metricsCache[uuid];
    }

    // Return pending request if exists
    if (pendingRequests[uuid]) {
      return pendingRequests[uuid];
    }

    // Make new request
    pendingRequests[uuid] = api
      .emailPerformance(uuid)
      .then((response) => {
        // Store in cache
        metricsCache[uuid] = response.stats;
        return response.stats;
      })
      .finally(() => {
        // Remove from pending requests
        delete pendingRequests[uuid];
      });

    return pendingRequests[uuid];
  },

  /**
   * Check if metrics exist in cache
   * @param {string} uuid - Email UUID
   * @returns {boolean} - Whether metrics exist in cache
   */
  hasMetrics(uuid) {
    return !!metricsCache[uuid];
  },

  /**
   * Clear all cached metrics
   */
  clearCache() {
    Object.keys(metricsCache).forEach((key) => {
      delete metricsCache[key];
    });
  },
};
