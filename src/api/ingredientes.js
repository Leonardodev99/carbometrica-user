// API SIMULADA. Valores inventados para testes: não usar como referência nutricional.
import { contaDoToken } from './auth';
import { ErroApi } from './erros';
import { esperar, semAcentos, uuid } from './rede';

const CATEGORIAS = ['Cereais e derivados', 'Frutas', 'Tubérculos', 'Leguminosas', 'Hortícolas'].map(
  (nome, i) => ({ id: uuid(6, i), nome })
);
const FONTES = [
  { id: uuid(7, 0), nome: 'Tabela de teste A', referencia: 'Dados inventados', ano: 2024, nivel_confianca: 'medio' },
  { id: uuid(7, 1), nome: 'Rótulo do produto', referencia: null, ano: null, nivel_confianca: 'baixo' },
];

let proximo = 100;
let proximoDetalhe = 900;

function criar(campos, i) {
  const id = uuid(3, i);
  return {
    id,
    estado: 'cru',
    fibra_100g: null,
    indice_glicemico: null,
    origem_angola: false,
    status: 'aprovado',
    categoria_id: null,
    fonte_dados_id: null,
    proposto_por: null,
    dono: null, // email de quem propôs (só no mock)
    motivo_rejeicao: null,
    imagem_url: null,
    sinonimos: [],
    ...campos,
    medidas: (campos.medidas ?? []).map(([descricao, gramas_equivalentes], j) => ({
      id: uuid(4, i * 10 + j),
      ingrediente_id: id,
      descricao,
      gramas_equivalentes,
    })),
  };
}

// [nome, estado, carbo, fibra, categoria, de Angola, medidas]
const APROVADOS = [
  ['Aveia', 'cru', 55, 10, 0, false, [['1 colher de sopa', 10]]],
  ['Arroz', 'cozido', 28, 0, 0, false, [['1 colher de sopa', 25], ['1 chávena', 160]]],
  ['Banana', 'cru', 23, 2.6, 1, false, [['1 unidade média', 100]]],
  ['Batata-doce', 'cozido', 20, 3, 2, true, [['1 unidade média', 150]]],
  ['Feijão', 'cozido', 14, 8, 3, false, [['1 concha', 90]]],
  ['Funge de milho', 'cozido', 24, 1, 0, true, [['1 porção', 200]]],
  ['Maçã', 'cru', 14, 2.4, 1, false, [['1 unidade média', 130]]],
  ['Mandioca', 'cozido', 38, 1.8, 2, true, []],
  ['Pão de trigo', 'cozido', 50, 2.7, 0, false, [['1 unidade', 50]]],
];

export const INGREDIENTES = [
  ...APROVADOS.map(([nome_principal, estado, carbo_100g, fibra_100g, cat, origem_angola, medidas], i) =>
    criar(
      {
        nome_principal,
        estado,
        carbo_100g,
        fibra_100g,
        origem_angola,
        medidas,
        categoria_id: CATEGORIAS[cat].id,
        fonte_dados_id: FONTES[0].id,
      },
      i
    )
  ),
  criar(
    { nome_principal: 'Kizaca', estado: 'cozido', carbo_100g: 6, fibra_100g: 3, origem_angola: true, categoria_id: CATEGORIAS[4].id, status: 'pendente', dono: 'ana@exemplo.com' },
    50
  ),
  criar(
    { nome_principal: 'Bolacha caseira', estado: 'seco', carbo_100g: 95, categoria_id: CATEGORIAS[0].id, status: 'rejeitado', dono: 'ana@exemplo.com', motivo_rejeicao: 'O valor de carboidratos parece demasiado alto. Indica a fonte.' },
    51
  ),
];

const semDono = ({ dono, ...i }) => i;
const semDetalhe = (i) => {
  const { medidas, sinonimos, ...resto } = semDono(i);
  return resto;
};

function passa(i, email, { status = 'aprovado', categoria_id, estado, origem_angola }) {
  return (
    i.status === status &&
    (status === 'aprovado' || i.dono === email) && // pendentes e rejeitados: só os meus
    (!categoria_id || i.categoria_id === categoria_id) &&
    (!estado || i.estado === estado) &&
    (origem_angola === undefined || i.origem_angola === origem_angola)
  );
}

function visivel(token, id) {
  const conta = contaDoToken(token);
  const i = INGREDIENTES.find((x) => x.id === id && (x.status === 'aprovado' || x.dono === conta.chave));
  if (!i) throw new ErroApi(404, { erro: 'Ingrediente não encontrado' });
  return { i, conta };
}

/** Só se altera um ingrediente meu que esteja pendente. */
function meuPendente(token, id) {
  const { i, conta } = visivel(token, id);
  if (i.dono !== conta.chave || i.status !== 'pendente') {
    throw new ErroApi(403, { erro: 'Só podes alterar os teus ingredientes pendentes' });
  }
  return i;
}

function paginar(todos, page, limit) {
  return {
    total: todos.length,
    pagina: page,
    paginas: Math.ceil(todos.length / limit),
    dados: todos.slice((page - 1) * limit, page * limit),
  };
}

/** GET /ingredientes?q= — com q devolve um ARRAY simples (secção 1) */
export async function pesquisarIngredientes(token, q, filtros = {}) {
  await esperar();
  const { chave: email } = contaDoToken(token);
  return INGREDIENTES.filter(
    (i) =>
      passa(i, email, filtros) &&
      [i.nome_principal, ...i.sinonimos.map((s) => s.nome)].some((n) => semAcentos(n).includes(semAcentos(q)))
  ).map(semDetalhe);
}

/** GET /ingredientes (sem q: paginado) */
export async function listarIngredientes(token, { page = 1, limit = 20, ...filtros } = {}) {
  await esperar();
  const { chave: email } = contaDoToken(token);
  const todos = INGREDIENTES.filter((i) => passa(i, email, filtros))
    .sort((a, b) => a.nome_principal.localeCompare(b.nome_principal))
    .map(semDetalhe);
  return paginar(todos, page, limit);
}

/** GET /ingredientes/:id (com categoria, fonte, sinónimos e medidas) */
export async function obterIngrediente(token, id) {
  await esperar();
  const { i } = visivel(token, id);
  return {
    ...semDono(i),
    medidas: [...i.medidas],
    sinonimos: [...i.sinonimos],
    categoria: CATEGORIAS.find((c) => c.id === i.categoria_id) ?? null,
    fonte: FONTES.find((f) => f.id === i.fonte_dados_id) ?? null,
  };
}

/** GET /ingredientes/:id/calcular?gramas= */
export async function calcularCarbo(token, id, gramas) {
  await esperar();
  const { i } = visivel(token, id);
  if (!(gramas > 0)) throw new ErroApi(400, { erro: 'gramas deve ser um número maior que 0' });
  const arredondar = (n) => Math.round(n * 100) / 100;
  return {
    ingrediente: i.nome_principal,
    estado: i.estado,
    gramas,
    carbo_g: arredondar((i.carbo_100g * gramas) / 100),
    carbo_liquido_g: arredondar((Math.max(i.carbo_100g - (i.fibra_100g ?? 0), 0) * gramas) / 100),
    aprovado: i.status === 'aprovado',
  };
}

function semDuplicado(dados, ignorarId) {
  const igual = INGREDIENTES.some(
    (x) =>
      x.id !== ignorarId &&
      semAcentos(x.nome_principal) === semAcentos(dados.nome_principal) &&
      x.estado === dados.estado &&
      x.fonte_dados_id === dados.fonte_dados_id
  );
  if (igual) throw new ErroApi(409, { erro: 'Já existe um ingrediente com este nome, estado e fonte' });
}

/** POST /ingredientes — nasce "pendente" */
export async function proporIngrediente(token, campos) {
  await esperar();
  const conta = contaDoToken(token);
  if (!campos.nome_principal || campos.carbo_100g === undefined || !campos.categoria_id) {
    throw new ErroApi(400, { erro: 'Indica o nome, os carboidratos e a categoria' });
  }
  const novo = criar({ ...campos, status: 'pendente', dono: conta.chave, proposto_por: conta.id }, proximo++);
  semDuplicado(novo);
  INGREDIENTES.push(novo);
  return semDetalhe(novo);
}

/** PUT /ingredientes/:id */
export async function atualizarIngrediente(token, id, campos) {
  await esperar();
  const i = meuPendente(token, id);
  semDuplicado({ ...i, ...campos }, id);
  Object.assign(i, campos);
  return semDetalhe(i);
}

/** DELETE /ingredientes/:id */
export async function apagarIngrediente(token, id) {
  await esperar();
  const i = meuPendente(token, id);
  INGREDIENTES.splice(INGREDIENTES.indexOf(i), 1);
}

/** POST /ingredientes/:id/sinonimos */
export async function adicionarSinonimo(token, id, { nome, idioma }) {
  await esperar();
  const i = meuPendente(token, id);
  if (!nome || !idioma) throw new ErroApi(400, { erro: 'Indica o nome e o idioma' });
  i.sinonimos.push({ id: uuid(8, proximoDetalhe++), ingrediente_id: id, nome, idioma });
}

/** POST /ingredientes/:id/medidas */
export async function adicionarMedida(token, id, { descricao, gramas_equivalentes }) {
  await esperar();
  const i = meuPendente(token, id);
  if (!descricao || !(gramas_equivalentes > 0)) {
    throw new ErroApi(400, { erro: 'Indica a descrição e os gramas' });
  }
  i.medidas.push({ id: uuid(4, proximoDetalhe++), ingrediente_id: id, descricao, gramas_equivalentes });
}

/** GET /categorias e GET /fontes-dados (paginadas, 50 por página) */
export async function listarCategorias(token) {
  await esperar();
  contaDoToken(token);
  return paginar(CATEGORIAS, 1, 50);
}

export async function listarFontes(token) {
  await esperar();
  contaDoToken(token);
  return paginar(FONTES, 1, 50);
}
