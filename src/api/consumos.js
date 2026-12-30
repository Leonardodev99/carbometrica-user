// API SIMULADA
import { contaDoToken } from './auth';
import { CONSUMOS, PERFIS } from './dadosSimulados';
import { ErroRede } from './erros';

const esperar = () => new Promise((r) => setTimeout(r, 300 + Math.random() * 500));
let jaFalhou = false;

/** Dia de Angola (UTC+1), no formato AAAA-MM-DD */
const hojeEmAngola = () => new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 10);

/** GET /consumos/resumo (secção 3.5) */
export async function resumoDoDia(token) {
  await esperar();
  const conta = contaDoToken(token);
  // Conta de teste: o primeiro pedido falha, para experimentar o "Tentar novamente"
  if (conta.email === 'falha@exemplo.com' && !jaFalhou) {
    jaFalhou = true;
    throw new ErroRede();
  }
  const data = hojeEmAngola();
  const registos = (CONSUMOS[conta.email] ?? []).map(([refeicao, hora, gramas, receita], i) => ({
    id: `10000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
    usuario_id: conta.id,
    refeicao,
    data_hora: new Date(`${data}T${hora}:00+01:00`).toISOString(),
    porcoes_consumidas: 1,
    carbo_consumido_g: gramas,
    receita_id: receita ? `20000000-0000-4000-8000-${String(i).padStart(12, '0')}` : null,
    receita: receita ? { id: `20000000-0000-4000-8000-${String(i).padStart(12, '0')}`, nome: receita } : null,
  }));
  const total = registos.reduce((s, r) => s + r.carbo_consumido_g, 0);
  const porRefeicao = {};
  registos.forEach((r) => {
    porRefeicao[r.refeicao] = (porRefeicao[r.refeicao] ?? 0) + r.carbo_consumido_g;
  });
  const meta = PERFIS[conta.email]?.meta_carbo_dia_g ?? null;
  return {
    data,
    total_dia_g: total,
    por_refeicao_g: porRefeicao,
    meta_carbo_dia_g: meta,
    meta_restante_g: meta === null ? null : Math.max(meta - total, 0),
    percentagem_da_meta: meta === null ? null : Math.round((total / meta) * 100),
    registos,
  };
}
