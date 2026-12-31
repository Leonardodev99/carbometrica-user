// API SIMULADA. Valores inventados para testes: não usar como referência nutricional.
import { contaDoToken } from './auth';
import { ErroApi } from './erros';
import { esperar, semAcentos, uuid } from './rede';

// [nome, porções, carboidratos totais, pública]
export const RECEITAS = [
  ['Arroz da Ana', 2, 56, false],
  ['Funge com feijão', 3, 204, true],
  ['Papa de aveia com banana', 1, 34, true],
  ['Muamba de galinha com arroz', 4, 180, true],
  ['Salada de frutas', 2, 45, true],
  ['Batata-doce assada', 2, 62, true],
].map(([nome, num_porcoes, carbo_total_g, publica], i) => ({
  id: uuid(2, i),
  nome,
  descricao: null,
  num_porcoes,
  carbo_total_g,
  carbo_por_porcao_g: Math.round((carbo_total_g / num_porcoes) * 100) / 100,
  publica,
  dona: publica ? null : 'ana@exemplo.com',
  imagem_url: null,
  moderacao: null,
}));

export const receitaVisivel = (id, email) => {
  const r = RECEITAS.find((x) => x.id === id && (x.publica || x.dona === email));
  if (!r) throw new ErroApi(404, { erro: 'Receita não encontrada' });
  return r;
};

/** GET /receitas?q=&page=&limit= (lista paginada) */
export async function listarReceitas(token, { q = '', page = 1, limit = 20 } = {}) {
  await esperar();
  const { email } = contaDoToken(token);
  const todas = RECEITAS.filter(
    (r) => (r.publica || r.dona === email) && semAcentos(r.nome).includes(semAcentos(q))
  );
  return {
    total: todas.length,
    pagina: page,
    paginas: Math.ceil(todas.length / limit),
    dados: todas.slice((page - 1) * limit, page * limit),
  };
}
