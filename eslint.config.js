// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // Data fetching on mount (load() → setState after await) is intentional here.
    rules: { 'react-hooks/set-state-in-effect': 'off' },
  },
]);
