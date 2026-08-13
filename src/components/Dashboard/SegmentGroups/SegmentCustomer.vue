<template>
  <div>
    <div class="xpl-data-card card-wrapper">
      <div class="card-content align-items">
        <div
          :class="{ column: !isHqSyncedSegment, 'hq-row': isHqSyncedSegment }"
        >
          <p class="title">{{ data.fullname ?? data?.account_name }}</p>
          <p class="subtitle" v-if="!isHqSyncedSegment && !isHqOnlySegment">
            Entered on {{ $filters.humanDateTimeTz(data.created_at) }}
          </p>
        </div>

        <div
          :class="{
            'details-wrapper': true,
            'details-wrapper-align': !isHqSyncedSegment,
          }"
        >
          <div v-if="isHqSyncedSegment" class="customer-details">
            <xpl-icon
              icon="people"
              size="20"
              background-color="transparent"
            ></xpl-icon>
            <p class="subtitle">
              {{ data?.synced_customers_count }}
            </p>
          </div>
          <xpl-icon
            icon="chevron-right"
            size="16"
            @click="handleCustomerClick()"
            class="icon"
          ></xpl-icon>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { switchMembership } from '@/api';
import { buildAccountScopedHrefAfterSwitch } from '@/utils/router';

export default {
  props: ['data', 'isHqSyncedSegment', 'isHqOnlySegment'],

  methods: {
    handleCustomerClick() {
      if (!this.isHqSyncedSegment) {
        this.$router.push(`contacts/${this.data.uuid}`);
      } else {
        this.switchAccount(this.data.account_id, this.data.uuid);
      }
    },
    async switchAccount(accountId, segmentUuid) {
      const payload = {
        account_id: accountId,
        redirect_url: `/contacts/lists/${segmentUuid}`,
      };

      try {
        const response = await switchMembership(payload);
        await this.$store.dispatch('refreshUser');
        this.$message({ type: 'success', message: response });

        window.location.href = await buildAccountScopedHrefAfterSwitch(
          response.redirect_url || '/calendar',
          { accountId }
        );
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.card-content {
  display: flex;
  width: 100%;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  max-height: 56px;
}

.card-wrapper {
  width: 100%;
  max-width: 100%;
  padding: 0.7rem 1rem;
  border-width: 1px;
}

.title {
  font-weight: 500;
  font-size: 16px;

  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: auto;
}

.subtitle {
  font-weight: 400;
  color: #6a6d7d;

  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: auto;
}

p {
  margin: 0;
}

.icon {
  cursor: pointer;
}

.icon.disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.column {
  max-width: 90%;
}

.customer-details {
  display: flex;
  flex-direction: row;
  align-items: center;
}

.hq-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  max-width: 75%;
  flex-shrink: 1;
  justify-content: flex-start;
}

.details-wrapper {
  display: flex;
  flex-direction: row;
  justify-content: flex-end;
  align-items: center;
  width: 25%;
  justify-content: space-between;
}

.details-wrapper-align {
  justify-content: flex-end;
}
</style>
