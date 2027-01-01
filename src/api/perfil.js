// API SIMULADA
import { contaDoToken } from './auth';
import { PERFIS } from './dadosSimulados';
import { ErroApi } from './erros';
import { esperar } from './rede';

const LIMITES = {
  meta_carbo_dia_g: [1, 1000, 'A meta diária deve estar entre 1 e 1000 g'],
  meta_carbo_refeicao_g: [1, 500, 'A meta por refeição deve estar entre 1 e 500 g'],
  peso_kg: [1, 500, 'O peso deve estar entre 1 e 500 kg'],
};

function resposta(conta) {
  const p = PERFIS[conta.chave];
  return {
    id: conta.id,
    usuario_id: conta.id,
    ...p,
    metas_definidas: p.meta_carbo_dia_g !== null && p.meta_carbo_refeicao_g !== null,
  };
}

/** GET /users/:meuId/perfil (secção 3.2) */
export async function obterPerfil(token) {
  await esperar();
  const conta = contaDoToken(token);
  if (!PERFIS[conta.chave]) throw new ErroApi(404, { erro: 'Perfil de saúde ainda não criado' });
  return resposta(conta);
}

/** PUT /users/:meuId/perfil (todos os campos são opcionais) */
export async function guardarPerfil(token, corpo) {
  await esperar();
  const conta = contaDoToken(token);
  const detalhes = Object.entries(LIMITES)
    .filter(([campo, [min, max]]) => campo in corpo && !(corpo[campo] >= min && corpo[campo] <= max))
    .map(([, [, , mensagem]]) => mensagem);
  if (detalhes.length) throw new ErroApi(400, { erro: 'Dados inválidos', detalhes });

  const antigo = PERFIS[conta.chave] ?? {
    tipo_diabetes: null,
    meta_carbo_dia_g: null,
    meta_carbo_refeicao_g: null,
    peso_kg: null,
    definido_por: 'proprio',
  };
  const metasMudaram = ['meta_carbo_dia_g', 'meta_carbo_refeicao_g'].some(
    (c) => c in corpo && corpo[c] !== antigo[c]
  );
  PERFIS[conta.chave] = {
    ...antigo,
    ...corpo,
    definido_por: metasMudaram ? 'proprio' : antigo.definido_por,
  };
  return resposta(conta);
}
