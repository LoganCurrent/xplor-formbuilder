<template>
  <div
    v-if="visible"
    :class="[
      'custom-alert',
      `custom-alert--${type}`,
      {
        'custom-alert--with-icon': showIcon,
        'custom-alert--closable': closable,
      },
    ]"
    :style="attrs.style"
    role="alert"
  >
    <div class="custom-alert__content">
      <div v-if="showIcon" class="custom-alert__icon">
        <ApolloIcon :icon="iconComponent" :size="30" />
      </div>
      <div class="custom-alert__text">
        <div v-if="title" class="custom-alert__title">{{ title }}</div>
        <div v-if="description" class="custom-alert__description">
          {{ description }}
        </div>
        <div class="custom_alert_slot">
          <slot></slot>
        </div>
      </div>
      <div v-if="closable" class="custom-alert__close" @click="handleClose">
        <ApolloIcon icon="xmark" :size="13" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, useAttrs } from 'vue';
import ApolloIcon from './ApolloIcon.vue';

const attrs = useAttrs();

const props = defineProps({
  title: {
    type: String,
    default: '',
  },
  description: {
    type: String,
    default: '',
  },
  type: {
    type: String,
    default: 'info',
    validator: (value) =>
      ['success', 'warning', 'info', 'error', 'alert'].includes(value),
  },
  closable: {
    type: Boolean,
    default: true,
  },
  showIcon: {
    type: Boolean,
    default: false,
  },
  center: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['close']);

const visible = ref(true);

const iconComponent = computed(() => {
  const icons = {
    success: 'circle-info',
    warning: 'alert-hex',
    info: 'circle-info',
    error: 'x-circle-fill',
    alert: 'circle-info',
  };
  return icons[props.type] || 'circle-info';
});

const handleClose = () => {
  visible.value = false;
  emit('close');
};
</script>

<style scoped>
.custom-alert {
  padding: 8px 16px;
  margin: 0;
  box-sizing: border-box;
  overflow: hidden;
  opacity: 1;
  display: flex;
  align-items: flex-start;
  transition: opacity 0.2s;
}

.custom-alert__content {
  display: flex;
  width: 100%;
  align-items: center;
}

.custom-alert__icon {
  margin-right: 8px;
  margin-top: 1px;
  flex-shrink: 0;
}

.custom-alert__text {
  flex: 1;
  line-height: 1.4;
}

.custom-alert__title {
  font-size: 13px;
  font-weight: bold;
  margin: 0;
  line-height: 18px;
}

.custom-alert__description {
  font-size: 12px;
  margin: 5px 0 0 0;
  line-height: 18px;
}

.custom-alert__close {
  margin-left: 8px;
  cursor: pointer;
  opacity: 0.75;
  flex-shrink: 0;
  padding: 4px;
  margin-top: -2px;
}

.custom-alert__close:hover {
  opacity: 1;
}

/* Type variants */
.custom-alert--success {
  background-color: #f0f9ff;
  border-color: #b3d8ff;
  color: #067f7c;
}

.custom-alert--warning {
  background-color: #fdf6ec;
  border-color: #f5dab1;
  color: #e6a23c;
}

.custom-alert--info {
  background-color: #f4f4f5;
  border-color: #d3d4d6;
  color: #909399;
}

.custom-alert--error {
  background-color: #fef0f0;
  border-color: #fbc4c4;
  color: #f56c6c;
}

.custom-alert--alert {
  background-color: #efe9fc;
  border-color: #d3c5f5;
  color: #6a6d7d;
}

/* With icon styling */
.custom-alert--with-icon .custom-alert__title {
  font-size: 13px;
}

.custom-alert--with-icon .custom-alert__description {
  font-size: 12px;
}
.custom_alert_slot {
  font-size: 12px;
}
</style>
