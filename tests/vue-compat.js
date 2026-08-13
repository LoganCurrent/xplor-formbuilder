/**
 * Find a wrapper in a DOMWrapperArray that matches a predicate.
 * @param {DOMWrapperArray} wrappers - Result of wrapper.findAll(selector)
 * @param {function(wrapper): boolean} predicate - Function returning true for the desired wrapper
 * @returns {DOMWrapper|VueWrapper|undefined}
 */
export function findWrapperMatching(wrappers, predicate) {
  for (let i = 0; i < wrappers.length; i++) {
    const w = wrappers.at(i);
    if (predicate(w)) return w;
  }
  return undefined;
}

/**
 * Read props from a VTU wrapper in a Vue 3–compatible way.
 * DOMWrapper (from find on selectors) has no `.props()`; VueWrapper does.
 */
export function getWrapperProps(wrapper, key) {
  if (wrapper && typeof wrapper.props === 'function') {
    return key !== undefined ? wrapper.props(key) : wrapper.props();
  }

  const el = wrapper && wrapper.element;
  const comp = el && el.__vueParentComponent;
  const proxy = comp && comp.proxy;
  if (proxy && proxy.$props) {
    const raw = proxy.$props;
    return key !== undefined ? raw[key] : { ...raw };
  }

  throw new Error(
    'getWrapperProps: could not resolve props from this wrapper. Use findComponent(Component) or assert DOM attributes.'
  );
}
