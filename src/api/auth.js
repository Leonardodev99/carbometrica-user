// API SIMULADA. Na ligação final troca-se só este ficheiro por fetch.
import { ErroApi, ErroRede } from './erros';

/** Contas de teste (só existem no mock). Senha de todas: senha1234 */
const SENHA = 'senha1234';
const CONTAS = {
  'ana@exemplo.com': { nome: 'Ana Silva', papel: 'usuario', confirmada: true },
  'nut@exemplo.com': { nome: 'Dra. Nut', papel: 'nutricionista', confirmada: true },
  'novo@exemplo.com': { nome: 'Novo Utilizador', papel: 'usuario', confirmada: false },
};
const EMAIL_SEM_REDE = 'semrede@exemplo.com';
const JANELA_MS = 15 * 60 * 1000;
const falhas = {};

const esperar = () => new Promise((r) => setTimeout(r, 300 + Math.random() * 500));

function utilizador(email) {
  const { nome, papel } = CONTAS[email];
  return {
    id: `00000000-0000-4000-8000-${String(Object.keys(CONTAS).indexOf(email)).padStart(12, '0')}`,
    nome,
    email,
    papel,
    foto: null,
    foto_url: null,
    email_confirmado_em: '2026-12-09T02:31:02.258Z',
    criado_em: '2026-12-09T02:31:02.258Z',
  };
}

const novosTokens = (email) => ({
  token: `mock-acesso|${email}|${Date.now()}`,
  refresh_token: `mock-refresh|${email}|${Date.now()}`,
});

const emailDoToken = (token) => {
  const email = token?.split('|')[1];
  if (!CONTAS[email]) throw new ErroApi(401, { erro: 'Sessão inválida ou expirada. Entra novamente' });
  return email;
};

/** POST /auth/login */
export async function login(email, senha) {
  await esperar();
  if (email === EMAIL_SEM_REDE) throw new ErroRede();

  const recentes = (falhas[email] ?? []).filter((t) => Date.now() - t < JANELA_MS);
  if (recentes.length >= 5) {
    const segundos = Math.ceil((recentes[0] + JANELA_MS - Date.now()) / 1000);
    throw new ErroApi(429, {
      erro: `Demasiados pedidos. Tenta novamente dentro de ${Math.ceil(segundos / 60)} minutos.`,
      tentar_novamente_em_s: segundos,
    });
  }
  const conta = CONTAS[email];
  if (!conta || senha !== SENHA) {
    falhas[email] = [...recentes, Date.now()];
    throw new ErroApi(401, { erro: 'Email ou senha inválidos' });
  }
  if (!conta.confirmada) {
    throw new ErroApi(403, { erro: 'Confirma o teu email antes de entrar', codigo: 'EMAIL_NAO_CONFIRMADO' });
  }
  delete falhas[email];
  return { ...novosTokens(email), usuario: utilizador(email) };
}

/** POST /auth/refresh */
export async function refresh(refreshToken) {
  await esperar();
  return novosTokens(emailDoToken(refreshToken));
}

/** GET /auth/me */
export async function eu(token) {
  await esperar();
  return utilizador(emailDoToken(token));
}

/** POST /auth/logout */
export async function logout(_refreshToken) {
  await esperar();
}
