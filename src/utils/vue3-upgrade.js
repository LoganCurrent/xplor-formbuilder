export { useRouter, useRoute } from 'vue-router';

/**
 * Delete a property from a reactive object/array in a way that triggers updates.
 * Use instead of this.$delete(obj, key) for Vue 3 compatibility.
 *
 * @param {Object|Array} obj - Reactive object or array
 * @param {string|number} key - Property key or array index to remove
 */
export function deleteReactive(obj, key) {
  if (Array.isArray(obj)) {
    obj.splice(key, 1);
  } else {
    delete obj[key];
  }
}
