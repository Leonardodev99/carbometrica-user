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
// Cada conta tem uma chave fixa: os outros mocks guardam os dados por ela,
// para que mudar de email não os perca.
Object.entries(CONTAS).forEach(([chave, conta], i) => Object.assign(conta, { email: chave, numero: i }));
const usadas = new Set(Object.keys(CONTAS));
let proximoNumero = usadas.size;
const chaveDe = (email) => Object.keys(CONTAS).find((k) => CONTAS[k].email === email);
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

function utilizador(chave) {
  const { nome, papel, email, numero, foto } = CONTAS[chave];
  return {
    id: `00000000-0000-4000-8000-${String(numero).padStart(12, '0')}`,
    nome,
    email,
    papel,
    foto: foto ? 'foto.jpg' : null,
    foto_url: foto ?? null,
    email_confirmado_em: '2026-12-09T02:31:02.258Z',
    criado_em: '2026-12-09T02:31:02.258Z',
  };
}

// Sessões (aparelhos) por conta
const diasAtras = (d) => new Date(Date.now() - d * 86400000).toISOString();
const sessao = (id, user_agent, entrou, renovada = entrou) => ({
  id,
  user_agent,
  entrou_em: diasAtras(entrou),
  ultima_renovacao_em: diasAtras(renovada),
  expira_em: diasAtras(renovada - 30),
});
const SESSOES = {
  'ana@exemplo.com': [
    sessao('s-tablet', 'CarboMetrica (Linux; Android 14)', 12, 3),
    sessao('s-pc', 'Mozilla/5.0 (Windows NT 10.0)', 20, 9),
  ],
};
const terminadas = new Set();
let proximaSessao = 0;

/** No telemóvel a sessão sobrevive a um reinício da app: recria-se se o mock a esqueceu. */
function sessaoDe(chave, sid) {
  if (terminadas.has(sid)) throw new ErroApi(401, { erro: 'Sessão inválida ou expirada. Entra novamente' });
  SESSOES[chave] ??= [];
  let s = SESSOES[chave].find((x) => x.id === sid);
  if (!s) SESSOES[chave].push((s = sessao(sid, 'CarboMetrica (este aparelho)', 0)));
  return s;
}

function terminar(chave, ids) {
  ids.forEach((id) => terminadas.add(id));
  SESSOES[chave] = (SESSOES[chave] ?? []).filter((s) => !ids.includes(s.id));
}

const novosTokens = (chave, sid = `s-${Date.now()}-${proximaSessao++}`) => {
  sessaoDe(chave, sid);
  return {
    token: `mock-acesso|${chave}|${Date.now()}|${sid}`,
    refresh_token: `mock-refresh|${chave}|${Date.now()}|${sid}`,
  };
};

const chaveDoToken = (token) => {
  const chave = token?.split('|')[1];
  if (!CONTAS[chave]) throw new ErroApi(401, { erro: 'Sessão inválida ou expirada. Entra novamente' });
  return chave;
};
const sidDoToken = (token) => token.split('|')[3];

/** Para os outros mocks: valida o token de acesso (dura 15 minutos) e devolve a conta. */
export function contaDoToken(token) {
  const chave = chaveDoToken(token);
  if (Date.now() - Number(token.split('|')[2]) >= 15 * 60 * 1000) {
    throw new ErroApi(401, { erro: 'Token expirado' });
  }
  return { ...utilizador(chave), chave };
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
  const chave = chaveDe(email);
  const conta = CONTAS[chave];
  if (!conta || senha !== (conta.senha ?? SENHA)) {
    falhas[email] = [...recentes, Date.now()];
    throw new ErroApi(401, { erro: 'Email ou senha inválidos' });
  }
  if (!conta.confirmada) {
    throw new ErroApi(403, { erro: 'Confirma o teu email antes de entrar', codigo: 'EMAIL_NAO_CONFIRMADO' });
  }
  delete falhas[email];
  return { ...novosTokens(chave), usuario: utilizador(chave) };
}

/** POST /auth/refresh */
export async function refresh(refreshToken) {
  await esperar();
  const chave = chaveDoToken(refreshToken);
  return novosTokens(chave, sidDoToken(refreshToken));
}

/** GET /auth/me */
export async function eu(token) {
  await esperar();
  return utilizador(contaDoToken(token).chave);
}

/** POST /auth/logout */
export async function logout(refreshToken) {
  await esperar();
  const chave = refreshToken?.split('|')[1];
  if (CONTAS[chave]) terminar(chave, [sidDoToken(refreshToken)]);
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
  const anterior = chaveDe(email);
  if (CONTAS[anterior]?.confirmada) throw new ErroApi(409, { erro: 'Já existe uma conta com este email' });

  // Um email por confirmar pode ser registado de novo (substitui a conta)
  const chave = anterior ?? (usadas.has(email) ? `${email}#${proximoNumero}` : email);
  usadas.add(chave);
  CONTAS[chave] = { nome, senha, email, numero: proximoNumero++, papel: 'usuario', confirmada: false };
  registos.push(Date.now());
  novoCodigo(email);
  const { email_confirmado_em, ...conta } = utilizador(chave);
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
  CONTAS[chaveDe(email)].confirmada = true;
}

/** POST /auth/reenviar-confirmacao — responde sempre o mesmo, 1 por minuto. */
export async function reenviarConfirmacao(email) {
  await esperar();
  const recente = codigos[email] && Date.now() - codigos[email].criadoEm < 60 * 1000;
  if (chaveDe(email) && !CONTAS[chaveDe(email)].confirmada && !recente) novoCodigo(email);
}

/** POST /auth/esqueci-senha — não revela se a conta existe. */
export async function esqueciSenha(email) {
  await esperar();
  if (email === EMAIL_SEM_REDE) throw new ErroRede();
  const recente = codigosSenha[email] && Date.now() - codigosSenha[email].criadoEm < 60 * 1000;
  if (chaveDe(email) && !recente) codigosSenha[email] = { criadoEm: Date.now(), tentativas: 0 };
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
  const chave = chaveDe(email);
  CONTAS[chave].senha = novaSenha;
  CONTAS[chave].confirmada = true;
}

// --- A minha conta (secções 2.4 e 2.5) ---

const emailsPendentes = {}; // chave -> { email, criadoEm, tentativas }

/** PUT /users/:meuId — o email não muda já: fica pendente até ao código */
export async function atualizarConta(token, { nome, email }) {
  await esperar();
  const { chave } = contaDoToken(token);
  if (nome !== undefined) {
    if (!nome.trim()) throw new ErroApi(400, { erro: 'Dados inválidos', detalhes: ['O nome é obrigatório'] });
    CONTAS[chave].nome = nome.trim();
  }
  if (email !== undefined && email !== CONTAS[chave].email) {
    if (chaveDe(email)) throw new ErroApi(409, { erro: 'Já existe uma conta com este email' });
    emailsPendentes[chave] = { email, criadoEm: Date.now(), tentativas: 0 };
    return { ...utilizador(chave), email_pendente: email };
  }
  return utilizador(chave);
}

/** POST /users/me/email/confirmar */
export async function confirmarNovoEmail(token, codigo) {
  await esperar();
  const { chave } = contaDoToken(token);
  const pedido = emailsPendentes[chave];
  const valido =
    pedido &&
    pedido.tentativas < 5 &&
    Date.now() - pedido.criadoEm < VALIDADE_MIN * 60 * 1000 &&
    codigo === CODIGO_DE_TESTE;
  if (!valido) {
    if (pedido) pedido.tentativas += 1;
    throw new ErroApi(400, { erro: 'Código inválido ou expirado' });
  }
  if (chaveDe(pedido.email)) throw new ErroApi(409, { erro: 'Já existe uma conta com este email' });
  CONTAS[chave].email = pedido.email;
  delete emailsPendentes[chave];
}

/** POST /users/me/foto (multipart, campo "foto") */
export async function enviarFoto(token, { uri, type, size }) {
  await esperar();
  const { chave } = contaDoToken(token);
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(type)) {
    throw new ErroApi(400, { erro: 'Só são aceites imagens PNG, JPEG ou WEBP' });
  }
  if (size > 5 * 1024 * 1024) throw new ErroApi(413, { erro: 'Ficheiro demasiado grande' });
  CONTAS[chave].foto = uri;
  return utilizador(chave);
}

/** DELETE /users/me/foto */
export async function apagarFoto(token) {
  await esperar();
  delete CONTAS[contaDoToken(token).chave].foto;
}

/** PUT /users/me/senha — devolve um par novo; os outros aparelhos saem */
export async function mudarSenha(token, senhaAtual, novaSenha) {
  await esperar();
  const { chave } = contaDoToken(token);
  if (senhaAtual !== (CONTAS[chave].senha ?? SENHA)) {
    throw new ErroApi(400, { erro: 'A senha atual está errada' });
  }
  if (novaSenha.length < 8 || novaSenha.length > 72) {
    throw new ErroApi(400, { erro: 'Dados inválidos', detalhes: ['A senha deve ter entre 8 e 72 caracteres'] });
  }
  CONTAS[chave].senha = novaSenha;
  const sid = sidDoToken(token);
  terminar(chave, SESSOES[chave].map((s) => s.id).filter((id) => id !== sid));
  return { mensagem: 'Senha alterada', ...novosTokens(chave, sid) };
}

/** GET /auth/sessoes */
export async function listarSessoes(token) {
  await esperar();
  const { chave } = contaDoToken(token);
  const sid = sidDoToken(token);
  sessaoDe(chave, sid);
  return SESSOES[chave].map((s) => ({ ...s, atual: s.id === sid }));
}

/** DELETE /auth/sessoes/:id */
export async function terminarSessao(token, id) {
  await esperar();
  const { chave } = contaDoToken(token);
  if (!SESSOES[chave]?.some((s) => s.id === id)) throw new ErroApi(404, { erro: 'Sessão não encontrada' });
  terminar(chave, [id]);
}

/** DELETE /auth/sessoes */
export async function terminarOutras(token) {
  await esperar();
  const { chave } = contaDoToken(token);
  const outras = SESSOES[chave].map((s) => s.id).filter((id) => id !== sidDoToken(token));
  terminar(chave, outras);
  return { terminadas: outras.length };
}

/** POST /auth/logout-todos */
export async function logoutTodos(token) {
  await esperar();
  const { chave } = contaDoToken(token);
  terminar(chave, (SESSOES[chave] ?? []).map((s) => s.id));
}

/** DELETE /users/:meuId */
export async function apagarConta(token) {
  await esperar();
  const { chave } = contaDoToken(token);
  delete CONTAS[chave];
  delete SESSOES[chave];
}
