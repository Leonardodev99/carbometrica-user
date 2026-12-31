// API SIMULADA. Valores inventados para testes: não usar como referência nutricional.
import { contaDoToken } from './auth';
import { PERFIS } from './dadosSimulados';
import { ErroApi } from './erros';
import { INGREDIENTES } from './ingredientes';
import { esperar, semAcentos, uuid } from './rede';

const AUTORA = 'ana@exemplo.com';
const arredondar = (n) => Math.round(n * 100) / 100;
let proximoItem = 500;
let proximaReceita = 50;

function criarItem(receitaId, { ingrediente_id, quantidade, medida_caseira_id = null }, id) {
  const ingrediente = INGREDIENTES.find((i) => i.id === ingrediente_id);
  if (!ingrediente) throw new ErroApi(400, { erro: 'ingrediente_id inválido' });
  const medida = medida_caseira_id && ingrediente.medidas.find((m) => m.id === medida_caseira_id);
  if (medida_caseira_id && !medida) throw new ErroApi(400, { erro: 'medida_caseira_id inválido' });
  if (!(quantidade > 0)) throw new ErroApi(400, { erro: 'A quantidade deve ser maior que 0' });
  const quantidade_g = arredondar(quantidade * (medida?.gramas_equivalentes ?? 1));
  return {
    id: id ?? uuid(5, proximoItem++),
    receita_id: receitaId,
    ingrediente_id,
    medida_caseira_id,
    quantidade,
    quantidade_g,
    carbo_g: arredondar((ingrediente.carbo_100g * quantidade_g) / 100),
    ingrediente: { id: ingrediente.id, nome_principal: ingrediente.nome_principal, estado: ingrediente.estado },
    medida: medida || null,
  };
}

// [nome, porções, pública, dona (null = outra pessoa), itens [ingrediente, gramas]]
const SEMENTE = [
  ['Arroz da Ana', 2, false, AUTORA, [['Arroz', 200]]],
  ['Funge com feijão', 3, true, null, [['Funge de milho', 500], ['Feijão', 600]]],
  ['Papa de aveia com banana', 1, true, null, [['Aveia', 20], ['Banana', 100]]],
  ['Muamba de galinha com arroz', 4, true, null, [['Arroz', 500], ['Batata-doce', 200]]],
  ['Salada de frutas', 2, true, AUTORA, [['Banana', 100], ['Maçã', 150]]],
  ['Batata-doce assada', 2, true, null, [['Batata-doce', 310]]],
  ['Bolo de banana', 8, false, AUTORA, [['Banana', 300], ['Aveia', 200]]],
];

const RECEITAS = SEMENTE.map(([nome, num_porcoes, publica, dona, itens], i) => {
  const id = uuid(2, i);
  return {
    id,
    dona,
    nome,
    descricao: null,
    modo_preparo: null,
    num_porcoes,
    peso_final_g: null,
    publica,
    imagem_url: null,
    criada_em: '2026-12-01T10:00:00.000Z',
    moderacao:
      nome === 'Bolo de banana'
        ? { ocultada_em: '2026-12-28T09:00:00.000Z', motivo: 'A descrição tem publicidade a uma marca.', revisao_pedida_em: null }
        : null,
    itens: itens.map(([n, g]) =>
      criarItem(id, { ingrediente_id: INGREDIENTES.find((x) => x.nome_principal === n).id, quantidade: g })
    ),
  };
});

const denuncias = new Set();

/** Formato da lista (3.8): os totais são sempre calculados pelo "servidor". */
function resumo(r, conta) {
  const total = arredondar(r.itens.reduce((s, i) => s + i.carbo_g, 0));
  const { dona, itens, moderacao, ...campos } = r;
  return {
    ...campos,
    usuario_id: dona === conta.email ? conta.id : uuid(9, 1),
    carbo_total_g: total,
    carbo_por_porcao_g: arredondar(total / r.num_porcoes),
    moderacao: dona === conta.email ? moderacao : null,
    imagem: r.imagem_url,
  };
}

function detalhe(r, conta) {
  const base = resumo(r, conta);
  const meta = PERFIS[conta.email]?.meta_carbo_refeicao_g;
  return {
    ...base,
    autor: { id: base.usuario_id, nome: r.dona === conta.email ? conta.nome : 'Carla Neto' },
    peso_por_porcao_g: r.peso_final_g ? arredondar(r.peso_final_g / r.num_porcoes) : null,
    percentagem_da_meta: meta ? Math.round((base.carbo_por_porcao_g / meta) * 100) : null,
    itens: r.itens.map((i) => ({ ...i })),
  };
}

function visivel(id, email) {
  const r = RECEITAS.find((x) => x.id === id && (x.publica || x.dona === email));
  if (!r) throw new ErroApi(404, { erro: 'Receita não encontrada' });
  return r;
}

/** Só o autor pode alterar (às outras pessoas: 404). */
function minha(token, id) {
  const conta = contaDoToken(token);
  const r = visivel(id, conta.email);
  if (r.dona !== conta.email) throw new ErroApi(404, { erro: 'Receita não encontrada' });
  return { r, conta };
}

/** Usado pelo mock dos consumos. */
export const receitaVisivel = (id, email) => resumo(visivel(id, email), { email });
export const idDaReceita = (nome) => RECEITAS.find((r) => r.nome === nome)?.id;

/** GET /receitas?minhas=&q=&page=&limit= */
export async function listarReceitas(token, { q = '', minhas = false, page = 1, limit = 20 } = {}) {
  await esperar();
  const conta = contaDoToken(token);
  const todas = RECEITAS.filter(
    (r) =>
      (minhas ? r.dona === conta.email : r.publica || r.dona === conta.email) &&
      semAcentos(r.nome).includes(semAcentos(q))
  );
  return {
    total: todas.length,
    pagina: page,
    paginas: Math.ceil(todas.length / limit),
    dados: todas.slice((page - 1) * limit, page * limit).map((r) => resumo(r, conta)),
  };
}

/** GET /receitas/:id */
export async function obterReceita(token, id) {
  await esperar();
  const conta = contaDoToken(token);
  return detalhe(visivel(id, conta.email), conta);
}

function validar(campos) {
  const detalhes = [];
  if ('nome' in campos && !campos.nome) detalhes.push('O nome é obrigatório');
  if ('num_porcoes' in campos && !(campos.num_porcoes > 0)) detalhes.push('O número de porções deve ser maior que 0');
  if (detalhes.length) throw new ErroApi(400, { erro: 'Dados inválidos', detalhes });
}

function nova(dados, dona) {
  const r = {
    id: uuid(2, proximaReceita++),
    dona,
    descricao: null,
    modo_preparo: null,
    num_porcoes: 1,
    peso_final_g: null,
    publica: false,
    imagem_url: null,
    criada_em: new Date().toISOString(),
    moderacao: null,
    itens: [],
    ...dados,
  };
  RECEITAS.unshift(r);
  return r;
}

/** POST /receitas */
export async function criarReceita(token, campos) {
  await esperar();
  const conta = contaDoToken(token);
  validar({ nome: '', ...campos });
  return resumo(nova(campos, conta.email), conta);
}

/** PUT /receitas/:id */
export async function atualizarReceita(token, id, campos) {
  await esperar();
  const { r, conta } = minha(token, id);
  validar(campos);
  Object.assign(r, campos);
  return resumo(r, conta);
}

/** DELETE /receitas/:id */
export async function apagarReceita(token, id) {
  await esperar();
  const { r } = minha(token, id);
  RECEITAS.splice(RECEITAS.indexOf(r), 1);
}

/** POST /receitas/:id/ingredientes */
export async function adicionarItem(token, id, item) {
  await esperar();
  const { r } = minha(token, id);
  r.itens.push(criarItem(id, item));
}

/** PUT /receitas/:id/ingredientes/:itemId */
export async function atualizarItem(token, id, itemId, { quantidade, medida_caseira_id }) {
  await esperar();
  const { r } = minha(token, id);
  const i = r.itens.findIndex((x) => x.id === itemId);
  if (i < 0) throw new ErroApi(404, { erro: 'Item não encontrado' });
  const antigo = r.itens[i];
  r.itens[i] = criarItem(
    id,
    {
      ingrediente_id: antigo.ingrediente_id,
      quantidade,
      medida_caseira_id: medida_caseira_id === undefined ? antigo.medida_caseira_id : medida_caseira_id,
    },
    itemId
  );
}

/** DELETE /receitas/:id/ingredientes/:itemId */
export async function removerItem(token, id, itemId) {
  await esperar();
  const { r } = minha(token, id);
  r.itens = r.itens.filter((x) => x.id !== itemId);
}

/** POST /receitas/:id/publicar */
export async function publicarReceita(token, id) {
  await esperar();
  const { r } = minha(token, id);
  if (r.moderacao) throw new ErroApi(409, { erro: 'Esta receita foi ocultada pelo administrador' });
  r.publica = true;
}

/** POST /receitas/:id/duplicar — cópia privada, sem imagem */
export async function duplicarReceita(token, id) {
  await esperar();
  const conta = contaDoToken(token);
  const { id: _, dona, itens, publica, imagem_url, criada_em, moderacao, ...campos } = visivel(id, conta.email);
  const copia = nova({ ...campos, nome: `${campos.nome} (cópia)` }, conta.email);
  copia.itens = itens.map((i) => criarItem(copia.id, i));
  return resumo(copia, conta);
}

/** POST /receitas/:id/imagem (multipart) / DELETE */
export async function enviarImagem(token, id, ficheiro) {
  await esperar();
  const { r } = minha(token, id);
  if (ficheiro.size > 5 * 1024 * 1024) throw new ErroApi(413, { erro: 'Ficheiro demasiado grande' });
  r.imagem_url = ficheiro.uri;
}

export async function apagarImagem(token, id) {
  await esperar();
  minha(token, id).r.imagem_url = null;
}

/** POST /receitas/:id/denunciar */
export async function denunciarReceita(token, id, motivo) {
  await esperar();
  const conta = contaDoToken(token);
  const r = visivel(id, conta.email);
  if (!motivo) throw new ErroApi(400, { erro: 'Indica o motivo' });
  if (r.dona === conta.email) throw new ErroApi(409, { erro: 'Não podes denunciar a tua própria receita' });
  const chave = `${conta.email}|${id}`;
  if (denuncias.has(chave)) throw new ErroApi(409, { erro: 'Já tens uma denúncia aberta para esta receita' });
  denuncias.add(chave);
}

/** POST /receitas/:id/pedir-revisao */
export async function pedirRevisao(token, id) {
  await esperar();
  const { r } = minha(token, id);
  if (!r.moderacao) throw new ErroApi(409, { erro: 'Esta receita não está ocultada' });
  r.moderacao = { ...r.moderacao, revisao_pedida_em: new Date().toISOString() };
}
