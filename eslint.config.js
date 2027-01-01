import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'src/**/*', 'master-admin/**/*', 'dashboard/**/*', 'public-view/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
