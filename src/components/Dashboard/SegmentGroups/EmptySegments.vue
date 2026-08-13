<template>
  <div class="empty-segments">
    <div class="wrapper empty-state" v-if="!loading && !hasSegments">
      <img
        src="https://assets.brandbot.com/public/dashboards/growth-example-1.svg"
        alt="empty_state"
      />
      <div class="text-container">
        <span class="title">The groups behind the growth</span>
        <span class="description">
          Discover the key segment groups that drive engagement, conversion, and
          retention. These insights help visualize customer journeys and focus
          resources where they'll have the greatest impact.
        </span>
        <button class="xpl-button xpl-button--primary" @click="onGetStarted">
          Get Started
        </button>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'EmptySegments',
  props: {
    loading: {
      type: Boolean,
      default: false,
    },
    hasSegments: {
      type: Boolean,
      default: false,
    },
    onGetStarted: {
      type: Function,
      default: () => {},
    },
  },
  data() {
    return {
      showSidebar: false,
    };
  },
};
</script>
<style lang="scss" scoped>
.wrapper {
  display: flex;
  justify-content: center;
  gap: 5rem;
  padding: 20px;
  background: white;
  border: 1px solid var(--border-default, #e1e2e8);
  min-height: 460px;
  border-radius: 0 8px 8px 8px;
  background: linear-gradient(97.02deg, #ffffff 44.52%, #f7f3ff 99.52%);
  margin-top: 2rem;
}

.title {
  font-weight: 500;
  font-size: var(--xpl-size-font-title-1);
  margin: 0;
}

.empty-state {
  grid-template-columns: none;
  justify-items: center;
  align-items: center;
  img {
    width: 35%;
  }
}

.text-container {
  max-width: 568px;
  display: flex;
  flex-direction: column;
  gap: 10px;

  button {
    width: 180px;
  }
}

.description {
  font-size: var(--xpl-size-font-body);
  color: var(--xpl-color-gray-900);
  margin-bottom: 1.5rem;
}
</style>
