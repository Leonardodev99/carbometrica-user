export const REFEICOES = [
  ['pequeno_almoco', 'Pequeno-almoço'],
  ['almoco', 'Almoço'],
  ['lanche', 'Lanche'],
  ['jantar', 'Jantar'],
  ['ceia', 'Ceia'],
];

const DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** 19.333 -> "19,3" */
export const gramas = (n) => String(Math.round(n * 10) / 10).replace('.', ',');

/** "2026-12-30" -> "Quarta-feira, 30 de dezembro" (a data vem da API: dia de Angola) */
export function dataPorExtenso(data) {
  const [a, m, d] = data.split('-').map(Number);
  return `${DIAS[new Date(Date.UTC(a, m - 1, d)).getUTCDay()]}, ${d} de ${MESES[m - 1]}`;
}

/** Hora no fuso do telemóvel */
export function hora(iso) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** "1,5" -> 1.5 ; devolve null se não for um número */
export function lerNumero(texto) {
  const limpo = texto.trim().replace(',', '.');
  return /^\d+(\.\d*)?$|^\.\d+$/.test(limpo) ? Number(limpo) : null;
}

export function refeicaoPelaHora(h = new Date().getHours()) {
  if (h >= 5 && h < 11) return 'pequeno_almoco';
  if (h >= 11 && h < 15) return 'almoco';
  if (h >= 15 && h < 18) return 'lanche';
  if (h >= 18 && h < 22) return 'jantar';
  return 'ceia';
}
