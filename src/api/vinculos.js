// API SIMULADA (secções 3.9, 3.10 e 4.5 do contrato).
import { contaDoToken } from './auth';
import { ErroApi } from './erros';
import { esperar, uuid } from './rede';

// Nutricionistas que o mock "conhece"
const NUTRICIONISTAS = {
  'nut@exemplo.com': 'Dra. Nut',
  'marta.nutri@exemplo.com': 'Dra. Marta Lopes',
  'joao.nutri@exemplo.com': 'Dr. João Manuel',
  'carla.nutri@exemplo.com': 'Dra. Carla Dias',
};

const outro = (email) => ({
  id: uuid(9, 100 + Object.keys(NUTRICIONISTAS).indexOf(email)),
  nome: NUTRICIONISTAS[email],
  email,
  papel: 'nutricionista',
  foto_url: null,
});

const diasAtras = (d) => new Date(Date.now() - d * 86400000).toISOString();
let proximo = 0;
const novoId = () => uuid(9, 200 + proximo++);

function vinculo(email, { status, enviadoPorMim, criado, aceito = null }) {
  return {
    id: novoId(),
    status,
    enviado_por_mim: enviadoPorMim,
    pode_aceitar: status === 'pendente' && !enviadoPorMim,
    criado_em: criado,
    aceito_em: aceito,
    outro: outro(email),
  };
}

const evento = (v, tipo, feitoPorMim, quando = new Date().toISOString()) => ({
  id: novoId(),
  vinculo_id: v.id,
  tipo,
  feito_por_mim: feitoPorMim,
  criado_em: quando,
  outro: v.outro,
});

const VINCULOS = {}; // email da conta -> vínculos
const HISTORICO = {}; // email da conta -> acontecimentos

{
  const nut = vinculo('nut@exemplo.com', { status: 'ativo', enviadoPorMim: true, criado: diasAtras(40), aceito: diasAtras(39) });
  const marta = vinculo('marta.nutri@exemplo.com', { status: 'pendente', enviadoPorMim: false, criado: diasAtras(2) });
  const joao = vinculo('joao.nutri@exemplo.com', { status: 'pendente', enviadoPorMim: true, criado: diasAtras(5) });
  VINCULOS['ana@exemplo.com'] = [nut, marta, joao];
  HISTORICO['ana@exemplo.com'] = [
    evento(nut, 'convite', true, diasAtras(40)),
    evento(nut, 'aceite', false, diasAtras(39)),
    evento(joao, 'convite', true, diasAtras(5)),
    evento(marta, 'convite', false, diasAtras(2)),
  ];
}

function minhas(token) {
  const { chave: email } = contaDoToken(token);
  VINCULOS[email] ??= [];
  HISTORICO[email] ??= [];
  return { vinculos: VINCULOS[email], historico: HISTORICO[email] };
}

const paginar = (todos, page, limit) => ({
  total: todos.length,
  pagina: page,
  paginas: Math.ceil(todos.length / limit),
  dados: todos.slice((page - 1) * limit, page * limit),
});

const maisRecentes = (a, b) => b.criado_em.localeCompare(a.criado_em);

/** GET /vinculos */
export async function listarVinculos(token, { status, page = 1, limit = 20 } = {}) {
  await esperar();
  const { vinculos } = minhas(token);
  const todos = vinculos.filter((v) => !status || v.status === status).sort(maisRecentes);
  return paginar(todos.map((v) => ({ ...v })), page, limit);
}

const convites = []; // horas dos convites (limite: 20 por hora)

/** POST /vinculos */
export async function convidar(token, email) {
  await esperar();
  const { vinculos, historico } = minhas(token);
  const alvo = String(email ?? '').trim().toLowerCase();
  if (!alvo) throw new ErroApi(400, { erro: 'Indica o email do nutricionista' });
  const agora = Date.now();
  if (convites.filter((t) => agora - t < 3600000).length >= 20) {
    throw new ErroApi(429, { erro: 'Demasiados pedidos. Tenta novamente mais tarde.', tentar_novamente_em_s: 3600 });
  }
  convites.push(agora);
  if (!NUTRICIONISTAS[alvo]) {
    throw new ErroApi(404, { erro: 'Não encontrámos um nutricionista com esse email' });
  }
  const atual = vinculos.find((v) => v.outro.email === alvo);
  if (atual?.status === 'ativo') throw new ErroApi(409, { erro: 'Já estão vinculados' });
  if (atual?.enviado_por_mim) throw new ErroApi(409, { erro: 'Já enviaste um convite a esta pessoa' });
  if (atual) {
    // convite cruzado: fica ativo logo
    Object.assign(atual, { status: 'ativo', pode_aceitar: false, aceito_em: new Date().toISOString() });
    historico.push(evento(atual, 'aceite', true));
    return { ...atual };
  }
  const novo = vinculo(alvo, { status: 'pendente', enviadoPorMim: true, criado: new Date().toISOString() });
  vinculos.push(novo);
  historico.push(evento(novo, 'convite', true));
  return { ...novo };
}

function meuVinculo(vinculos, id) {
  const v = vinculos.find((x) => x.id === id);
  if (!v) throw new ErroApi(404, { erro: 'Vínculo não encontrado' });
  return v;
}

/** POST /vinculos/:id/aceitar */
export async function aceitar(token, id) {
  await esperar();
  const { vinculos, historico } = minhas(token);
  const v = meuVinculo(vinculos, id);
  if (v.status === 'ativo') throw new ErroApi(409, { erro: 'Já estão vinculados' });
  if (v.enviado_por_mim) throw new ErroApi(403, { erro: 'Sem permissão para aceitar este convite' });
  Object.assign(v, { status: 'ativo', pode_aceitar: false, aceito_em: new Date().toISOString() });
  historico.push(evento(v, 'aceite', true));
  return { ...v };
}

/** DELETE /vinculos/:id — recusar, cancelar ou terminar */
export async function removerVinculo(token, id) {
  await esperar();
  const { vinculos, historico } = minhas(token);
  const v = meuVinculo(vinculos, id);
  const tipo = v.status === 'ativo' ? 'terminado' : v.enviado_por_mim ? 'cancelado' : 'recusado';
  vinculos.splice(vinculos.indexOf(v), 1);
  historico.push(evento(v, tipo, true));
}

/** GET /vinculos/historico */
export async function historicoDeVinculos(token, { tipo, page = 1, limit = 20 } = {}) {
  await esperar();
  const { historico } = minhas(token);
  return paginar(historico.filter((e) => !tipo || e.tipo === tipo).sort(maisRecentes), page, limit);
}
