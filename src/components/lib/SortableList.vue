<template>
  <component :is="tag" ref="containerRef" v-bind="$attrs">
    <slot></slot>
  </component>
</template>

<script>
export default { inheritAttrs: false };
</script>
<script setup>
import {
  ref,
  computed,
  watch,
  nextTick,
  onMounted,
  onBeforeUnmount,
} from 'vue';
import Sortable from 'sortablejs';

/**
 * Vue 3-compatible drag-and-drop list using Sortable.js directly.
 * Replaces vuedraggable for cross-version stability.
 *
 * Usage:
 *   <SortableList v-model="myList" @end="onEnd" :options="{ animation: 150 }">
 *     <div v-for="item in myList" :key="item.id">{{ item.name }}</div>
 *   </SortableList>
 *
 * Props: list, or modelValue (Vue 3 v-model); tag, options, disabled.
 * Events: input, update:modelValue, end(evt).
 */
const props = defineProps({
  /** Array to reorder (Vue 3 v-model) */
  modelValue: {
    type: Array,
    default: null,
  },
  /** Explicit list binding when not using v-model (e.g. :list="x" @input="x = $event") */
  list: {
    type: Array,
    default: null,
  },
  /** Root element tag (e.g. 'div', 'transition-group') */
  tag: {
    type: String,
    default: 'div',
  },
  /** Sortable.js options (animation, ghostClass, direction, etc.) */
  options: {
    type: Object,
    default: () => ({}),
  },
  /** When true, dragging is disabled */
  disabled: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['input', 'update:modelValue', 'end']);

const containerRef = ref(null);
const sortableInstance = ref(null);

const boundList = computed(() => props.list ?? props.modelValue);

function initSortable() {
  if (!containerRef.value || sortableInstance.value) return;
  const opts = {
    animation: 150,
    ...props.options,
    onEnd: (evt) => {
      handleEnd(evt);
      if (props.options.onEnd) {
        props.options.onEnd(evt);
      }
    },
  };
  sortableInstance.value = Sortable.create(containerRef.value, opts);
}

function destroySortable() {
  if (sortableInstance.value) {
    sortableInstance.value.destroy();
    sortableInstance.value = null;
  }
}

function revertSortableDom(evt) {
  const from = evt.from;
  const item = evt.item;
  if (!from || !item || typeof from.appendChild !== 'function') return;
  const oldIndex = evt.oldIndex;
  const children = Array.from(from.children);
  const itemIndex = children.indexOf(item);
  if (itemIndex === -1) return;
  children.splice(itemIndex, 1);
  children.splice(oldIndex, 0, item);
  for (const el of children) {
    from.appendChild(el);
  }
}

function handleEnd(evt) {
  const noChange =
    evt.oldIndex === evt.newIndex || !Array.isArray(boundList.value);
  if (noChange) return;
  revertSortableDom(evt);
  const list = [...boundList.value];
  const [item] = list.splice(evt.oldIndex, 1);
  list.splice(evt.newIndex, 0, item);
  emit('input', list);
  emit('update:modelValue', list);
  emit('end', evt);
}

watch(
  () => props.disabled,
  (val) => {
    if (val) {
      destroySortable();
    } else {
      nextTick(() => {
        if (!props.disabled) {
          initSortable();
        }
      });
    }
  }
);

onMounted(() => {
  if (!props.disabled) {
    initSortable();
  }
});

onBeforeUnmount(() => {
  destroySortable();
});
</script>
