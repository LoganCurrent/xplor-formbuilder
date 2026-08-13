<template>
  <div v-if="isLoading" class="usage-loading">
    <div class="loading-spinner"></div>
    <p>Checking segment usage...</p>
  </div>

  <div v-else-if="showUsage" class="usage-display">
    <div class="usage-container warning">
      <div class="usage-icon">
        <ApolloIcon icon="triangle-warning" />
      </div>
      <div class="usage-content">
        <div class="usage-title">Cannot delete segments with usage</div>
        <div class="usage-description">
          This Segment(s) Is In Use In Your HQ Account:
        </div>
        <div class="usage-details">
          <div class="segments-usage">
            <div
              v-for="segment in segmentsWithUsage"
              :key="segment.id"
              class="segment-usage"
            >
              <div class="segment-name">Segment: {{ segment.name }}</div>
              <div class="segment-usage-details">
                <div
                  v-if="segment.usage.campaigns.length > 0"
                  class="usage-section"
                >
                  <strong
                    >Campaigns ({{ segment.usage.campaigns.length }}):</strong
                  >
                  <ul>
                    <li
                      v-for="campaign in segment.usage.campaigns"
                      :key="campaign.id"
                    >
                      {{ campaign.campaign_name }} - {{ campaign.usage_type }}
                      {{ campaign.name ? `- ${campaign.name}` : '' }}
                    </li>
                  </ul>
                </div>
                <div
                  v-if="segment.usage.scheduled_emails.length > 0"
                  class="usage-section"
                >
                  <strong
                    >Scheduled Emails ({{
                      segment.usage.scheduled_emails.length
                    }}):</strong
                  >
                  <ul>
                    <li
                      v-for="email in segment.usage.scheduled_emails"
                      :key="email.id"
                    >
                      {{ email.name }}
                    </li>
                  </ul>
                </div>
                <div
                  v-if="segment.usage.segment_rules.length > 0"
                  class="usage-section"
                >
                  <strong
                    >Smart Segments ({{
                      segment.usage.segment_rules.length
                    }}):</strong
                  >
                  <ul>
                    <li
                      v-for="smartSegment in segment.usage.segment_rules"
                      :key="smartSegment.id"
                    >
                      {{ smartSegment.name }}
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="usage-description" style="margin-top: 12px">
          Please update these items to delete this segment
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'SegmentUsageDisplay',
  props: {
    segmentsUsage: {
      type: Array,
      default: () => [],
    },
    isLoading: {
      type: Boolean,
      default: false,
    },
  },
  computed: {
    showUsage() {
      return this.segmentsUsage && this.segmentsUsage.some((s) => s.has_usage);
    },
    segmentsWithUsage() {
      return (this.segmentsUsage || []).filter((s) => s.has_usage);
    },
  },
};
</script>

<style lang="scss" scoped>
.usage-loading {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 20px 0;
  padding: 16px;
  background-color: #f8f9fa;
  border-radius: 8px;
}

.loading-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid #e9ecef;
  border-top: 2px solid #6923f4;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.usage-display {
  margin-bottom: 20px;
}

.usage-container {
  display: flex;
  gap: 12px;
  padding: 16px;
  border-radius: 8px;
  background-color: #fef3c7;
  border: 1px solid #f59e0b;
}

.usage-icon {
  flex-shrink: 0;
  color: #f59e0b;
}

.usage-content {
  flex: 1;
}

.usage-title {
  font-weight: 600;
  margin-bottom: 8px;
  font-size: 0.875rem;
  color: #92400e;
}

.usage-description {
  font-size: 0.875rem;
  color: #92400e;
}

.usage-details {
  font-size: 0.875rem;
  max-height: 400px;
  overflow-y: auto;
  padding-right: 8px;
}

.usage-details::-webkit-scrollbar {
  width: 6px;
}

.usage-details::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.usage-details::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.usage-details::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

.usage-section {
  margin-bottom: 12px;
}

.usage-section ul {
  margin: 4px 0 0 0;
  padding-left: 20px;
}

.usage-section li {
  margin-bottom: 2px;
  color: #92400e;
}

.segments-usage {
  margin-top: 12px;
  max-height: 250px;
  overflow-y: auto;
  padding-right: 8px;
}

.segments-usage::-webkit-scrollbar {
  width: 6px;
}

.segments-usage::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.segments-usage::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.segments-usage::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

.segment-usage {
  margin-bottom: 16px;
  padding: 12px;
  background-color: rgba(255, 255, 255, 0.5);
  border-radius: 6px;
  border-left: 3px solid #f59e0b;
}

.segment-usage:last-child {
  margin-bottom: 8px;
}

.segment-name {
  font-weight: 600;
  margin-bottom: 8px;
  font-size: 0.9rem;
}

.segment-usage-details {
  margin-left: 8px;
}

.segment-usage-details .usage-section {
  margin-bottom: 8px;
}

.segment-usage-details .usage-section ul {
  margin: 4px 0 0 16px;
  padding-left: 0;
}

.segment-usage-details .usage-section li {
  margin-bottom: 2px;
  font-size: 0.8rem;
}
</style>
