<template>
  <div
    class="campaign-items-list-item-complete-container"
    @click="$emit('click')"
  >
    <div class="campaign-items-sidebar-item-top-row">
      <div class="campaign-items-sidebar-item-type flex-centered">
        <ApolloIcon v-if="item.type === 'task'" icon="clipboard" />
        <ApolloIcon v-if="item.type === 'tag'" icon="tag" />
        <ApolloIcon v-if="item.type === 'phone_call'" icon="phone" />
      </div>
      <div class="sidebar-item-name">
        {{ item.name }}
      </div>
    </div>
    <div class="campaign-items-sidebar-item-bottom-row">
      <div class="campaign-items-sidebar-item-status">
        <span class="active status-text" v-if="item.turned_on_at">Active</span>
        <span class="paused status-text" v-if="item.paused_at">Paused</span>
        <span
          class="draft status-text"
          v-if="!item.turned_on_at && !item.paused_at"
          >Draft</span
        >
        <div
          class="campaign-item-delay-cont"
          v-if="
            item.time_rule.choice === 'relative' &&
            item.time_rule.relative === 'Immediately'
          "
        >
          Delay: Immediately
        </div>
        <div
          class="campaign-item-delay-cont"
          v-if="
            item.time_rule.choice === 'both' &&
            item.time_rule.relative === 'Immediately'
          "
        >
          Send Immediately with rule
        </div>
        <div
          class="campaign-item-delay-cont"
          v-else-if="
            item.time_rule.choice === 'relative' &&
            item.time_rule.relative !== 'Immediately'
          "
        >
          Delay: <span class="delay-avg-cap">{{ displayDelayAverage }}</span>
        </div>
        <div
          class="campaign-item-delay-cont"
          v-else-if="
            item.time_rule.choice === 'both' &&
            item.time_rule.relative !== 'Immediately'
          "
        >
          Delay:
          <span class="delay-avg-cap">{{ displayDelayAverage }}</span> with rule
        </div>
        <div
          class="campaign-item-delay-cont"
          v-else-if="item.time_rule.choice === 'behavior'"
        >
          Wait until rule is met
        </div>
      </div>
    </div>
  </div>
</template>
<script>
export default {
  props: ['item'],
  emits: ['click'],
  computed: {
    displayDelayAverage() {
      if (
        this.item.time_rule.relative_count === 1 &&
        this.item.time_rule.relative !== 'Immediately'
      ) {
        return `${this.item.time_rule.relative_count} ${this.item.time_rule.relative.slice(0, -1)}`;
      } else if (this.item.time_rule.relative_count > 1) {
        return `${this.item.time_rule.relative_count} ${this.item.time_rule.relative}`;
      }
      return '';
    },
  },
};
</script>

<style lang="scss" scoped>
.campaign-items-sidebar {
  max-width: 100%;
  min-width: 23rem;
  background-color: #ffffff;
}
.campaign-items-sidebar-header {
  background-color: white;
}

.campaign-items-sidebar-item-top-row {
  display: flex;
  flex-direction: row;
  padding: 18px 0 0 12px;
  line-height: 1;
}
.campaign-items-sidebar-item-bottom-row {
  padding-left: 36px;
  padding-bottom: 18px;
}

.campaign-item-delay-cont {
  display: inline;
  font-weight: 400;
  font-size: 10px;
  line-height: 14px;
  color: #000000;
}
.sidebar-item-name {
  color: #000000;
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  padding-left: 12px;
  overflow: hidden;
  margin-right: 10px;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.sidebar-item-details-date {
  color: #161e27;
  font-family: Muli;
  font-size: 12px;
  letter-spacing: 0;
  line-height: 16px;
}

:deep(xpl-icon) {
  color: #272431;
}
.campaign-items-sidebar-item-status {
  line-height: 1;

  .status-text {
    font-weight: 400;
    font-size: 10px;
    line-height: 14px;
    padding: 0;
  }
  .active {
    color: #37b88f;
    border: none;
    margin-right: 10px;
  }
  .paused {
    color: #6a6d7d;
    border: none;
    margin-right: 10px;
  }
  .draft {
    color: #5088d6;
    border: none;
    margin-right: 10px;
  }
}
.svg-inline--fa {
  color: #272431;
}

.item-active {
  .svg-inline--fa {
    color: #6923f4;
  }
  .campaign-items-sidebar-item-status {
    color: #6923f4;

    .active {
      color: #6923f4;
    }
    .paused {
      color: #6923f4;
    }
    .draft {
      color: #6923f4;
    }
  }
}
</style>
