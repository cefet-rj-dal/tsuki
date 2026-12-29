// Executado antes do build da Vercel, onde as variaveis sao fornecidas pelo painel.
// Nao carrega .env local nem imprime valores.
function validateDeployEnv(env) {
  const errors = [];
  for (const key of [
    'REACT_APP_API_URL',
    'REACT_APP_FIREBASE_API_KEY',
    'REACT_APP_FIREBASE_AUTH_DOMAIN',
    'REACT_APP_FIREBASE_PROJECT_ID',
    'REACT_APP_FIREBASE_APP_ID',
  ]) {
    if (!env[key]?.trim()) errors.push(`Defina ${key} no ambiente de deploy.`);
  }
  if (env.REACT_APP_API_URL?.trim()) {
    try {
      const url = new URL(env.REACT_APP_API_URL);
      if (url.protocol !== 'https:' || url.hostname === 'localhost' ||
          url.hostname === '[::1]' || /^127\./.test(url.hostname) ||
          url.username || url.password || url.search || url.hash || url.pathname !== '/') {
        errors.push('REACT_APP_API_URL deve ser a origem HTTPS publica da API, sem caminho, credenciais ou parametros.');
      }
    } catch {
      errors.push('REACT_APP_API_URL deve ser uma URL HTTPS valida.');
    }
  }
  return errors;
}

if (require.main === module) {
  const errors = validateDeployEnv(process.env);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
  } else {
    console.log('Configuracao publica de deploy validada.');
  }
}

module.exports = { validateDeployEnv };
