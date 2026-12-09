import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

/**
 * Flat config for a Vite + React + TypeScript SPA.
 *
 * react-hooks is the rule set that matters here: this app runs a one-second
 * render loop for months on a kiosk, so a missed dependency is a correctness
 * bug, not a style nit.
 *
 * Only the classic `recommended` rules are on. The plugin's React Compiler
 * rules (`refs`, `set-state-in-effect`) target React 19 + the compiler; this
 * app is React 18 and deliberately writes a ref during render in two hooks,
 * which is the standard way to keep a callback fresh without re-subscribing.
 */
export default tseslint.config(
  { ignores: ['dist', 'node_modules', '.agents'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      // Unused args are already caught by tsc's noUnusedParameters; allowing a
      // leading underscore keeps intentional placeholders readable.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['vite.config.ts', 'vitest.config.ts'],
    languageOptions: { globals: globals.node },
  },
);