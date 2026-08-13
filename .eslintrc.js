// Shared for *.ts / *.tsx and for *.vue <script lang="ts">: vue-eslint-parser delegates the script to
// @typescript-eslint/parser — both overrides need the same extends + rules so TS constructs don't trip
// eslint:recommended's no-unused-vars (see comment on no-unused-vars below).
const typescriptEslintExtends = [
  'plugin:@typescript-eslint/eslint-recommended',
];
const typescriptEslintRules = {
  // Base rule must be off: it misreports TS (type-only imports, interfaces, etc.)
  'no-unused-vars': 'off',
  '@typescript-eslint/no-unused-vars': 'warn',
  '@typescript-eslint/no-explicit-any': 'off',
};

module.exports = {
  root: true,
  env: {
    browser: true,
    node: true,
    jest: true,
  },
  plugins: ['@typescript-eslint'],
  // Prettier must come after Vue so it can override formatting conflicts.
  extends: [
    'plugin:vue/vue3-strongly-recommended',
    'plugin:prettier/recommended',
    'eslint:recommended',
  ],
  rules: {
    'vue/multi-word-component-names': 0,
    'vue/require-v-for-key': 0,
    'vue/require-prop-types': 0,
    'no-prototype-builtins': 0,
    'vue/no-use-v-if-with-v-for': 'error',
    'vue/no-template-shadow': 0,
    'vue/no-v-html': 0,
    'vue/v-on-event-hyphenation': 0,
    'vue/attribute-hyphenation': 0,
    'vue/first-attribute-linebreak': 0,
    'vue/prop-name-casing': 0,

    // Legacy templates still use old slot/transition patterns in places; turn off until addressed.
    'vue/require-toggle-inside-transition': 0,
    'vue/no-deprecated-slot-attribute': 0,
  },
  overrides: [
    {
      files: ['*.ts', '*.tsx'],
      extends: typescriptEslintExtends,
      rules: typescriptEslintRules,
      parser: '@typescript-eslint/parser',
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
    },
    {
      files: ['*.vue'],
      extends: typescriptEslintExtends,
      rules: typescriptEslintRules,
      parser: 'vue-eslint-parser',
      parserOptions: {
        parser: '@typescript-eslint/parser',
        ecmaVersion: 'latest',
        sourceType: 'module',
        extraFileExtensions: ['.vue'],
      },
    },
  ],
};
