module.exports = {
  testMatch: ['**/*.spec.js', '**/*.spec.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/tests/unit-browser/'],
  moduleDirectories: ['node_modules', '<rootDir>'],
  moduleFileExtensions: ['js', 'jsx', 'ts', 'tsx', 'json', 'vue'],
  moduleNameMapper: {
    '^@/(.+)$': '<rootDir>/src/$1',
    '^@xplortech/xhb-embed$':
      '<rootDir>/node_modules/@xplortech/xhb-embed/dist/xcs-horizontal-builder.js',
    '^.+\\.(css|styl|less|sass|scss|png|jpg|ttf|woff|woff2)$':
      'jest-transform-stub',
  },
  transform: {
    // Use ./jest.transform.vue.js (not globals['vue-jest']) so isCustomElement is always
    // applied and cache keys stay correct when the predicate changes (see file header).
    '^.+\\.vue$': '<rootDir>/jest.transform.vue.js',
    '^.+\\.(js|mjs|ts|tsx)$': 'babel-jest',
    '^.+\\.(css|styl|less|sass|scss|png|jpg|ttf|woff|woff2)$':
      'jest-transform-stub',
  },
  transformIgnorePatterns: [
    '/node_modules/(?!(es-cookie|@xplortech/apollo-core|@xplortech/xhb-embed|perfect-debounce|vue-router|@vue)/)',
  ],
  testEnvironment: 'jest-environment-jsdom',
  testEnvironmentOptions: {
    customExportConditions: ['node', 'node-addons'],
  },
  setupFilesAfterEnv: ['./jest.setup.js'],
};
