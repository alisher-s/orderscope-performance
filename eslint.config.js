import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'dist-profiling', 'node_modules', 'reports', 'docs', 'submission'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['scripts/**'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    // The two versions are compared against each other, so neither may borrow code from the other.
    files: ['src/baseline/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [{ group: ['**/optimized/**'], message: 'baseline must not import optimized code.' }] }] },
  },
  {
    files: ['src/optimized/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [{ group: ['**/baseline/**'], message: 'optimized must not import baseline code.' }] }] },
  },
);
