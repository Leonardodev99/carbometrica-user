// API SIMULADA
import { contaDoToken } from './auth';
import { CONSUMOS, PERFIS } from './dadosSimulados';
import { ErroApi, ErroRede } from './erros';
import { idDaReceita, receitaVisivel } from './receitas';
import { esperar, uuid } from './rede';

let jaFalhou = false;
const guardados = {}; // email -> registos (só em memória)

/** Dia de Angola (UTC+1), no formato AAAA-MM-DD */
const diaDeAngola = (quando = Date.now()) =>
  new Date(new Date(quando).getTime() + 3600 * 1000).toISOString().slice(0, 10);

let proximoId = 1000;
const DIA_MS = 24 * 3600 * 1000;

function criar(conta, [refeicao, hora, g, nome], data) {
  const receitaId = nome ? idDaReceita(nome) : null;
  const receita = receitaId ? { id: receitaId, nome } : null;
  return {
    id: uuid(1, proximoId++),
    usuario_id: conta.id,
    refeicao,
    // um registo de teste nunca fica no futuro
    data_hora: new Date(Math.min(Date.parse(`${data}T${hora}:00+01:00`), Date.now() - 60000)).toISOString(),
    porcoes_consumidas: 1,
    carbo_consumido_g: g,
    receita_id: receita?.id ?? null,
    receita: receita && { id: receita.id, nome: receita.nome },
  };
}

function registosDe(conta) {
  if (!guardados[conta.chave]) {
    const hoje = CONSUMOS[conta.chave] ?? [];
    const lista = hoje.map((c) => criar(conta, c, diaDeAngola()));
    // Dias anteriores, para o histórico ter várias páginas
    if (hoje.length) {
      for (let d = 1; d <= 40; d++) {
        // alguns dias com um lanche grande, para haver dias acima da meta
        if (d % 6 === 2) lista.push(criar(conta, ['lanche', '16:00', 75, null], diaDeAngola(Date.now() - d * DIA_MS)));
        if (d === 5) continue; // um dia sem registos
        const data = diaDeAngola(Date.now() - d * DIA_MS);
        lista.push(
          criar(conta, ['pequeno_almoco', '07:30', 34, 'Papa de aveia com banana'], data),
          criar(conta, ['almoco', '12:45', 40 + ((d * 7) % 30), null], data),
          criar(conta, ['jantar', '19:30', 30 + ((d * 11) % 40), null], data)
        );
      }
    }
    guardados[conta.chave] = lista;
  }
  return guardados[conta.chave];
}

function totaisDoDia(conta, data) {
  const registos = registosDe(conta)
    .filter((r) => diaDeAngola(r.data_hora) === data)
    .sort((a, b) => a.data_hora.localeCompare(b.data_hora));
  const total = Math.round(registos.reduce((s, r) => s + r.carbo_consumido_g, 0) * 100) / 100;
  const meta = PERFIS[conta.chave]?.meta_carbo_dia_g ?? null;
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
  if (conta.chave === 'falha@exemplo.com' && !jaFalhou) {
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
    receita = receitaVisivel(receita_id, conta.chave);
    carbo = Math.round(receita.carbo_por_porcao_g * porcoes_consumidas * 100) / 100;
  } else if (!(carbo >= 0)) {
    throw new ErroApi(400, { erro: 'Indica receita_id ou, para um alimento avulso, carbo_consumido_g' });
  }

  const registos = registosDe(conta);
  const registo = {
    id: uuid(1, proximoId++),
    usuario_id: conta.id,
    refeicao,
    data_hora,
    porcoes_consumidas,
    carbo_consumido_g: carbo,
    receita_id: receita?.id ?? null,
  };
  registos.push({ ...registo, receita: receita && { id: receita.id, nome: receita.nome } });

  const { registos: _, meta_carbo_dia_g, ...dia } = totaisDoDia(conta, diaDeAngola(data_hora));
  const metaRefeicao = PERFIS[conta.chave]?.meta_carbo_refeicao_g;
  return {
    registo,
    excede_meta_refeicao: metaRefeicao != null && carbo > metaRefeicao, // só este registo
    excede_meta_dia: meta_carbo_dia_g !== null && dia.total_dia_g > meta_carbo_dia_g,
    dia,
  };
}

function meuRegisto(conta, id) {
  const r = registosDe(conta).find((x) => x.id === id);
  if (!r) throw new ErroApi(404, { erro: 'Registo não encontrado' });
  return r;
}

/** GET /consumos (lista paginada, do mais recente para o mais antigo) */
export async function listarConsumos(token, { de, ate, refeicao, page = 1, limit = 20 } = {}) {
  await esperar();
  const conta = contaDoToken(token);
  if (de && ate && de > ate) throw new ErroApi(400, { erro: 'A data inicial é depois da final' });
  const todos = registosDe(conta)
    .filter((r) => {
      const dia = diaDeAngola(r.data_hora);
      return (!de || dia >= de) && (!ate || dia <= ate) && (!refeicao || r.refeicao === refeicao);
    })
    .sort((a, b) => b.data_hora.localeCompare(a.data_hora));
  return {
    total: todos.length,
    pagina: page,
    paginas: Math.ceil(todos.length / limit),
    dados: todos.slice((page - 1) * limit, page * limit).map((r) => ({ ...r })),
  };
}

/** GET /consumos/:id */
export async function obterConsumo(token, id) {
  await esperar();
  return { ...meuRegisto(contaDoToken(token), id) };
}

/** PUT /consumos/:id */
export async function atualizarConsumo(token, id, corpo) {
  await esperar();
  const registo = meuRegisto(contaDoToken(token), id);
  if (corpo.refeicao) registo.refeicao = corpo.refeicao;
  if (corpo.data_hora) registo.data_hora = corpo.data_hora;
  // só se altera em registos sem receita; nos outros é ignorado
  if (!registo.receita_id && corpo.carbo_consumido_g >= 0) {
    registo.carbo_consumido_g = corpo.carbo_consumido_g;
  }
  const { receita, ...resposta } = registo;
  return resposta;
}

/** DELETE /consumos/:id */
export async function apagarConsumo(token, id) {
  await esperar();
  const conta = contaDoToken(token);
  meuRegisto(conta, id);
  guardados[conta.chave] = registosDe(conta).filter((r) => r.id !== id);
}

/** GET /consumos/resumo-periodo?de=&ate= (secção 3.6) */
export async function resumoDoPeriodo(token, { de, ate }) {
  await esperar();
  const conta = contaDoToken(token);
  if (de > ate) throw new ErroApi(400, { erro: 'A data inicial é depois da final' });
  const totalDias = Math.round((Date.parse(ate) - Date.parse(de)) / DIA_MS) + 1;
  if (totalDias > 93) throw new ErroApi(400, { erro: 'O período não pode ter mais de 93 dias' });

  const meta = PERFIS[conta.chave]?.meta_carbo_dia_g ?? null;
  const metaRefeicao = PERFIS[conta.chave]?.meta_carbo_refeicao_g ?? null;
  const arredondar = (n) => Math.round(n * 100) / 100;

  const dias = Array.from({ length: totalDias }, (_, i) => {
    const data = new Date(Date.parse(de) + i * DIA_MS).toISOString().slice(0, 10);
    const { registos, total_dia_g, percentagem_da_meta } = totaisDoDia(conta, data);
    const porRefeicao = {};
    registos.forEach((r) => {
      porRefeicao[r.refeicao] = (porRefeicao[r.refeicao] ?? 0) + r.carbo_consumido_g;
    });
    return {
      data,
      total_g: total_dia_g,
      por_refeicao_g: porRefeicao,
      num_registos: registos.length,
      percentagem_da_meta,
      acima_da_meta: meta === null ? null : total_dia_g > meta,
      refeicoes_acima_da_meta:
        meta === null
          ? null
          : Object.keys(porRefeicao).filter((k) => metaRefeicao !== null && porRefeicao[k] > metaRefeicao),
    };
  });

  const comRegisto = dias.filter((d) => d.num_registos > 0);
  const total = arredondar(dias.reduce((s, d) => s + d.total_g, 0));
  const maior = comRegisto.reduce((a, b) => (!a || b.total_g > a.total_g ? b : a), null);
  return {
    de,
    ate,
    total_dias: totalDias,
    meta_carbo_dia_g: meta,
    meta_carbo_refeicao_g: metaRefeicao,
    dias,
    totais: {
      total_g: total,
      media_dia_g: arredondar(total / totalDias),
      dias_com_registo: comRegisto.length,
      media_dias_com_registo_g: comRegisto.length ? arredondar(total / comRegisto.length) : null,
      dias_acima_da_meta: meta === null ? null : dias.filter((d) => d.acima_da_meta).length,
      maximo: maior && { data: maior.data, total_g: maior.total_g },
    },
  };
}
