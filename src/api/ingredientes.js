// API SIMULADA. Valores inventados para testes: não usar como referência nutricional.
import { contaDoToken } from './auth';
import { ErroApi } from './erros';
import { esperar, semAcentos, uuid } from './rede';

// [nome, estado, carbo/100 g, fibra/100 g, medidas [descrição, gramas]]
export const INGREDIENTES = [
  ['Aveia', 'cru', 55, 10, [['1 colher de sopa', 10]]],
  ['Arroz', 'cozido', 28, 0, [['1 colher de sopa', 25], ['1 chávena', 160]]],
  ['Banana', 'cru', 23, 2.6, [['1 unidade média', 100]]],
  ['Batata-doce', 'cozido', 20, 3, [['1 unidade média', 150]]],
  ['Feijão', 'cozido', 14, 8, [['1 concha', 90]]],
  ['Funge de milho', 'cozido', 24, 1, [['1 porção', 200]]],
  ['Maçã', 'cru', 14, 2.4, [['1 unidade média', 130]]],
  ['Mandioca', 'cozido', 38, 1.8, []],
  ['Pão de trigo', 'cozido', 50, 2.7, [['1 unidade', 50]]],
].map(([nome_principal, estado, carbo_100g, fibra_100g, medidas], i) => ({
  id: uuid(3, i),
  nome_principal,
  estado,
  carbo_100g,
  fibra_100g,
  status: 'aprovado',
  medidas: medidas.map(([descricao, gramas_equivalentes], j) => ({
    id: uuid(4, i * 10 + j),
    ingrediente_id: uuid(3, i),
    descricao,
    gramas_equivalentes,
  })),
}));

const encontrar = (id) => {
  const i = INGREDIENTES.find((x) => x.id === id);
  if (!i) throw new ErroApi(404, { erro: 'Ingrediente não encontrado' });
  return i;
};

/** GET /ingredientes?q= — com q devolve um ARRAY simples (secção 1) */
export async function pesquisarIngredientes(token, q) {
  await esperar();
  contaDoToken(token);
  return INGREDIENTES.filter((i) => semAcentos(i.nome_principal).includes(semAcentos(q))).map(
    ({ medidas, ...i }) => i
  );
}

/** GET /ingredientes/:id (com medidas caseiras) */
export async function obterIngrediente(token, id) {
  await esperar();
  contaDoToken(token);
  return encontrar(id);
}

/** GET /ingredientes/:id/calcular?gramas= */
export async function calcularCarbo(token, id, gramas) {
  await esperar();
  contaDoToken(token);
  if (!(gramas > 0)) throw new ErroApi(400, { erro: 'gramas deve ser um número maior que 0' });
  const i = encontrar(id);
  const arredondar = (n) => Math.round(n * 100) / 100;
  return {
    ingrediente: i.nome_principal,
    estado: i.estado,
    gramas,
    carbo_g: arredondar((i.carbo_100g * gramas) / 100),
    carbo_liquido_g: arredondar(((i.carbo_100g - i.fibra_100g) * gramas) / 100),
    aprovado: true,
  };
}
