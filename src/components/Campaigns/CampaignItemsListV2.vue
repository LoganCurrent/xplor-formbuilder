<template>
  <div>
    <div class="xpl-list-item">
      <div class="xpl-list-item-content">
        <div class="xpl-list-left">
          <div class="title-wrapper">
            <h5>{{ campaignItem?.name ?? '' }}</h5>
            <xpl-badge :variant="status.variant">
              {{ status.text }}
            </xpl-badge>
          </div>
          <ul class="xpl-list-item-metadata">
            <li class="bb-icon-text-wrapper">
              <xpl-icon :icon="metadata?.icon" :size="16"></xpl-icon
              >{{ metadata?.text }}
            </li>
          </ul>

          <div
            @click="handleClick"
            :class="{ 'view-details': true, disabled: campaignIsArchived }"
          >
            <p>View Details</p>
            <xpl-icon icon="chevron-right" :size="14"></xpl-icon>
          </div>
        </div>
        <div class="xpl-list-right">
          <div v-for="(item, index) in statsItems" :key="index">
            <h5 class="xpl-text-title-5">{{ item.text }}</h5>
            <h2 class="xpl-text-title-2">{{ item.number }}</h2>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import * as api from '@/api';

export default {
  name: 'CampaignItemsListV2',
  props: {
    campaignItem: {
      type: Object,
      required: true,
    },
    campaignIsArchived: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      emailMetrics: null,
    };
  },
  mounted() {
    if (this.campaignItem?.type === 'email' && this.campaignItem?.uuid) {
      this.fetchEmailMetrics();
    }
  },
  methods: {
    handleClick() {
      if (this.campaignIsArchived) return;
      return this.$router.push('/campaigns/items/' + this.campaignItem.uuid);
    },
    async fetchEmailMetrics() {
      try {
        const response = await api.emailPerformance(this.campaignItem.uuid);
        this.emailMetrics = response.stats;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
  },
  computed: {
    status() {
      const { paused_at, turned_on_at } = this.campaignItem;

      if (paused_at) {
        return { text: 'Paused', variant: 'inactive' };
      }
      if (turned_on_at) {
        return { text: 'Active', variant: 'success' };
      }
      return { text: 'Draft', variant: 'default' };
    },
    metadata() {
      const { type } = this.campaignItem;

      const typeMap = {
        email: { text: 'Email', icon: 'mail' },
        sms: { text: 'SMS', icon: 'comment-discussion' },
        tag: { text: 'Tag', icon: 'tag' },
        task: { text: 'Task', icon: 'clipboard' },
        phone_call: { text: 'Phone Call', icon: 'phone' },
      };

      return typeMap[type] ?? { text: '', icon: '' };
    },
    statsItems() {
      const {
        turned_on_at,
        paused_at,
        type,
        scheduled_emails,
        scheduled_sms,
        sent_sms,
        created_tasks,
        created_tags,
      } = this.campaignItem;

      if (!turned_on_at && !paused_at) return [];

      const safePretty = (val) =>
        !val ? '-' : this.$filters.prettyNumber(val);

      const isEmail = type === 'email';
      const isSms = type === 'sms';
      const isTagOrTask =
        type === 'tag' || type === 'task' || type === 'phone_call';

      if (isEmail) {
        const metrics = this.emailMetrics ?? {};
        return [
          { text: 'Scheduled', number: safePretty(scheduled_emails) },
          { text: 'Sent', number: safePretty(metrics.sent) },
          { text: 'Opened', number: safePretty(metrics.opened_unique) },
          { text: 'Clicked', number: safePretty(metrics.clicked_unique) },
        ];
      }

      if (isSms) {
        return [
          { text: 'Scheduled', number: safePretty(scheduled_sms) },
          { text: 'Sent', number: safePretty(sent_sms) },
        ];
      }

      if (isTagOrTask) {
        return [
          {
            text: 'Created',
            number: safePretty(created_tasks || created_tags),
          },
        ];
      }
      return [];
    },
  },
};
</script>

<style lang="scss" scoped>
.title-wrapper {
  display: flex;
  gap: 8px;
  align-items: center;

  h5 {
    margin: 0;
    font-weight: 500;
  }
}

.xpl-list-item {
  background: #ffff;
}

.xpl-list-left {
  flex-direction: column;
  gap: 6px;
  flex: 1;
}

.xpl-list-right {
  align-items: center;
  display: flex;
  flex: 3;
  gap: 2rem;
  text-align: center;
}

.view-details {
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  p {
    font-size: var(--xpl-size-font-callout);
    margin: 0;
    font-weight: 600;
  }

  &.disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.xpl-text-title-5 {
  color: #6a6d7d;
}

.xpl-list-item-metadata li {
  line-height: normal;
}

:deep(.xpl-badge) {
  font-size: 0.65rem;
  padding: 2px 8px;
  line-height: 1.2;
}
</style>
