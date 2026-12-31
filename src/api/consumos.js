// API SIMULADA
import { contaDoToken } from './auth';
import { CONSUMOS, PERFIS } from './dadosSimulados';
import { ErroApi, ErroRede } from './erros';
import { RECEITAS, receitaVisivel } from './receitas';
import { esperar, uuid } from './rede';

let jaFalhou = false;
const guardados = {}; // email -> registos (só em memória)

/** Dia de Angola (UTC+1), no formato AAAA-MM-DD */
const diaDeAngola = (quando = Date.now()) =>
  new Date(new Date(quando).getTime() + 3600 * 1000).toISOString().slice(0, 10);

function registosDe(conta) {
  guardados[conta.email] ??= (CONSUMOS[conta.email] ?? []).map(([refeicao, hora, g, nome], i) => {
    const receita = RECEITAS.find((r) => r.nome === nome) ?? null;
    return {
      id: uuid(1, i),
      usuario_id: conta.id,
      refeicao,
      data_hora: new Date(`${diaDeAngola()}T${hora}:00+01:00`).toISOString(),
      porcoes_consumidas: 1,
      carbo_consumido_g: g,
      receita_id: receita?.id ?? null,
      receita: receita && { id: receita.id, nome: receita.nome },
    };
  });
  return guardados[conta.email];
}

function totaisDoDia(conta, data) {
  const registos = registosDe(conta)
    .filter((r) => diaDeAngola(r.data_hora) === data)
    .sort((a, b) => a.data_hora.localeCompare(b.data_hora));
  const total = Math.round(registos.reduce((s, r) => s + r.carbo_consumido_g, 0) * 100) / 100;
  const meta = PERFIS[conta.email]?.meta_carbo_dia_g ?? null;
  return {
    registos,
    total_dia_g: total,
    meta_carbo_dia_g: meta,
    meta_restante_g: meta === null ? null : Math.max(meta - total, 0),
    percentagem_da_meta: meta === null ? null : Math.round((total / meta) * 100),
  };
}

/** GET /consumos/resumo (secção 3.5) */
export async function resumoDoDia(token) {
  await esperar();
  const conta = contaDoToken(token);
  // Conta de teste: o primeiro pedido falha, para experimentar o "Tentar novamente"
  if (conta.email === 'falha@exemplo.com' && !jaFalhou) {
    jaFalhou = true;
    throw new ErroRede();
  }
  const data = diaDeAngola();
  const dia = totaisDoDia(conta, data);
  const porRefeicao = {};
  dia.registos.forEach((r) => {
    porRefeicao[r.refeicao] = (porRefeicao[r.refeicao] ?? 0) + r.carbo_consumido_g;
  });
  return { data, por_refeicao_g: porRefeicao, ...dia };
}

/** POST /consumos */
export async function criarConsumo(token, corpo) {
  await esperar();
  const conta = contaDoToken(token);
  const { refeicao, receita_id, porcoes_consumidas = 1, data_hora = new Date().toISOString() } = corpo;
  if (!refeicao) throw new ErroApi(400, { erro: 'Indica a refeição' });

  let receita = null;
  let carbo = corpo.carbo_consumido_g;
  if (receita_id) {
    receita = receitaVisivel(receita_id, conta.email);
    carbo = Math.round(receita.carbo_por_porcao_g * porcoes_consumidas * 100) / 100;
  } else if (!(carbo >= 0)) {
    throw new ErroApi(400, { erro: 'Indica receita_id ou, para um alimento avulso, carbo_consumido_g' });
  }

  const registos = registosDe(conta);
  const registo = {
    id: uuid(1, registos.length + 100),
    usuario_id: conta.id,
    refeicao,
    data_hora,
    porcoes_consumidas,
    carbo_consumido_g: carbo,
    receita_id: receita?.id ?? null,
  };
  registos.push({ ...registo, receita: receita && { id: receita.id, nome: receita.nome } });

  const { registos: _, meta_carbo_dia_g, ...dia } = totaisDoDia(conta, diaDeAngola(data_hora));
  const metaRefeicao = PERFIS[conta.email]?.meta_carbo_refeicao_g;
  return {
    registo,
    excede_meta_refeicao: metaRefeicao != null && carbo > metaRefeicao, // só este registo
    excede_meta_dia: meta_carbo_dia_g !== null && dia.total_dia_g > meta_carbo_dia_g,
    dia,
  };
}
