// API SIMULADA. Na ligação final troca-se só este ficheiro por fetch.
import { ErroApi, ErroRede } from './erros';

/** Contas de teste (só existem no mock). Senha de todas: senha1234 */
const SENHA = 'senha1234';
const CONTAS = {
  'ana@exemplo.com': { nome: 'Ana Silva', papel: 'usuario', confirmada: true },
  'nut@exemplo.com': { nome: 'Dra. Nut', papel: 'nutricionista', confirmada: true },
  'bia@exemplo.com': { nome: 'Bia Costa', papel: 'usuario', confirmada: true },
  'falha@exemplo.com': { nome: 'Teste de Falha', papel: 'usuario', confirmada: true },
  'novo@exemplo.com': { nome: 'Novo Utilizador', papel: 'usuario', confirmada: false },
};
/** No mock não há email: o código é sempre este. */
export const CODIGO_DE_TESTE = '123456';
const VALIDADE_MIN = 15;
const codigos = {}; // email -> { criadoEm, tentativas }
const codigosSenha = {}; // email -> { criadoEm, tentativas }
const registos = []; // horas dos registos (limite: 10 por hora)
codigos['novo@exemplo.com'] = { criadoEm: Date.now() - 2 * 60 * 1000, tentativas: 0 };

const novoCodigo = (email) => {
  codigos[email] = { criadoEm: Date.now(), tentativas: 0 };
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

/** Para os outros mocks: valida o token de acesso (dura 15 minutos) e devolve a conta. */
export function contaDoToken(token) {
  const email = emailDoToken(token);
  if (Date.now() - Number(token.split('|')[2]) >= 15 * 60 * 1000) {
    throw new ErroApi(401, { erro: 'Token expirado' });
  }
  return utilizador(email);
}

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
  if (!conta || senha !== (conta.senha ?? SENHA)) {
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

/** POST /users */
export async function registar(nome, email, senha) {
  await esperar();
  if (email === EMAIL_SEM_REDE) throw new ErroRede();

  const recentes = registos.filter((t) => Date.now() - t < 60 * 60 * 1000);
  if (recentes.length >= 10) {
    throw new ErroApi(429, { erro: 'Demasiados pedidos. Tenta novamente mais tarde.' });
  }
  const detalhes = [];
  if (!nome) detalhes.push('O nome é obrigatório');
  if (senha.length < 8 || senha.length > 72) detalhes.push('A senha deve ter entre 8 e 72 caracteres');
  if (detalhes.length) throw new ErroApi(400, { erro: 'Dados inválidos', detalhes });
  if (CONTAS[email]?.confirmada) throw new ErroApi(409, { erro: 'Já existe uma conta com este email' });

  // Um email por confirmar pode ser registado de novo (substitui a conta)
  CONTAS[email] = { nome, senha, papel: 'usuario', confirmada: false };
  registos.push(Date.now());
  novoCodigo(email);
  const { email_confirmado_em, ...conta } = utilizador(email);
  return {
    ...conta,
    email_confirmado_em: null,
    mensagem: 'Enviámos um código para o teu email',
    validade_minutos: VALIDADE_MIN,
  };
}

/** POST /auth/confirmar-email — não abre sessão. Todos os erros dão a mesma resposta. */
export async function confirmarEmail(email, codigo) {
  await esperar();
  const pedido = codigos[email];
  const valido =
    pedido &&
    pedido.tentativas < 5 &&
    Date.now() - pedido.criadoEm < VALIDADE_MIN * 60 * 1000 &&
    codigo === CODIGO_DE_TESTE;
  if (!valido) {
    if (pedido) pedido.tentativas += 1;
    throw new ErroApi(400, { erro: 'Código inválido ou expirado' });
  }
  delete codigos[email];
  CONTAS[email].confirmada = true;
}

/** POST /auth/reenviar-confirmacao — responde sempre o mesmo, 1 por minuto. */
export async function reenviarConfirmacao(email) {
  await esperar();
  const recente = codigos[email] && Date.now() - codigos[email].criadoEm < 60 * 1000;
  if (CONTAS[email] && !CONTAS[email].confirmada && !recente) novoCodigo(email);
}

/** POST /auth/esqueci-senha — não revela se a conta existe. */
export async function esqueciSenha(email) {
  await esperar();
  if (email === EMAIL_SEM_REDE) throw new ErroRede();
  const recente = codigosSenha[email] && Date.now() - codigosSenha[email].criadoEm < 60 * 1000;
  if (CONTAS[email] && !recente) codigosSenha[email] = { criadoEm: Date.now(), tentativas: 0 };
}

/** POST /auth/redefinir-senha — também deixa o email confirmado. */
export async function redefinirSenha(email, codigo, novaSenha) {
  await esperar();
  if (novaSenha.length < 8 || novaSenha.length > 72) {
    throw new ErroApi(400, {
      erro: 'Dados inválidos',
      detalhes: ['A senha deve ter entre 8 e 72 caracteres'],
    });
  }
  const pedido = codigosSenha[email];
  const valido =
    pedido &&
    pedido.tentativas < 5 &&
    Date.now() - pedido.criadoEm < VALIDADE_MIN * 60 * 1000 &&
    codigo === CODIGO_DE_TESTE;
  if (!valido) {
    if (pedido) pedido.tentativas += 1;
    throw new ErroApi(400, { erro: 'Código inválido ou expirado' });
  }
  delete codigosSenha[email];
  CONTAS[email].senha = novaSenha;
  CONTAS[email].confirmada = true;
}
