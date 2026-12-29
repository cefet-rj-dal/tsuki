const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateDeployEnv } = require('./validate-deploy-env.cjs');

const valid = {
  REACT_APP_API_URL: 'https://tsuki-api.example.com',
  REACT_APP_FIREBASE_API_KEY: 'test-key',
  REACT_APP_FIREBASE_AUTH_DOMAIN: 'test.firebaseapp.com',
  REACT_APP_FIREBASE_PROJECT_ID: 'test',
  REACT_APP_FIREBASE_APP_ID: 'test-app',
};

test('aceita configuracao completa com API HTTPS', () => {
  assert.deepEqual(validateDeployEnv(valid), []);
});
test('recusa Firebase ausente e nao revela valores nos erros', () => {
  const errors = validateDeployEnv({ REACT_APP_API_URL: valid.REACT_APP_API_URL });
  assert.equal(errors.length, 4);
  assert.ok(errors.every(error => !error.includes(valid.REACT_APP_API_URL)));
});
test('recusa API local, HTTP, invalida ou com credenciais/caminho', () => {
  for (const url of ['http://api.example.com', 'https://localhost', 'https://127.0.0.1',
    'https://[::1]', 'invalid', 'https://user:password@api.example.com',
    'https://api.example.com/auth', 'https://api.example.com?key=value']) {
    assert.ok(validateDeployEnv({ ...valid, REACT_APP_API_URL: url }).length > 0, url);
  }
});
