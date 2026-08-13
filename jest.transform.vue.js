/**
 * Wraps @vue/vue3-jest so SFC compilation always receives vue-jest compilerOptions.
 *
 * Why: @vue/vue3-jest only reads `config.config.globals['vue-jest']`. Relying on
 * `jest.config.js` `globals` alone is fragile: Jest's serialized `configString` (used for
 * cache keys) cannot represent functions, so cache invalidation can miss changes to
 * `isCustomElement`, and some runs may behave like a stale or empty vue-jest config.
 * Merging here guarantees every `.vue` transform sees the same predicate, and the
 * cache key suffix forces invalidation when this file's behavior changes.
 */
const crypto = require('crypto');
const vueJestProcess = require('@vue/vue3-jest/lib/process');
const vueJestEntry = require('@vue/vue3-jest/lib/index.js');

/** Bump when changing custom-element rules so Jest discards old cached `.vue` output. */
const VUE_JEST_CACHE_BUST = 'vue-jest-xpl-xcs:v1';

const VUE_JEST_OPTIONS = {
  templateCompiler: {
    prettify: false,
  },
  compilerOptions: {
    isCustomElement: (tag) =>
      typeof tag === 'string' &&
      (tag.startsWith('xpl-') || tag.startsWith('xcs-')),
  },
};

function mergeVueJestIntoTransformConfig(config) {
  const project = config && config.config ? config.config : {};
  const prevGlobals = project.globals || {};
  const prevVueJest = prevGlobals['vue-jest'] || {};

  return {
    ...config,
    config: {
      ...project,
      globals: {
        ...prevGlobals,
        'vue-jest': {
          ...prevVueJest,
          ...VUE_JEST_OPTIONS,
        },
      },
    },
  };
}

module.exports = {
  process(src, filename, config) {
    return vueJestProcess(
      src,
      filename,
      mergeVueJestIntoTransformConfig(config)
    );
  },
  getCacheKey(fileData, filename, options) {
    const inner = vueJestEntry.getCacheKey(fileData, filename, options);
    return crypto
      .createHash('md5')
      .update(inner)
      .update(VUE_JEST_CACHE_BUST)
      .digest('hex');
  },
};
