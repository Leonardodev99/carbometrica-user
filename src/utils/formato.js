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

const dois = (n) => String(n).padStart(2, '0');

/** Dia de Angola (UTC+1) de um instante, AAAA-MM-DD */
export const diaDeAngola = (quando = Date.now()) =>
  new Date(new Date(quando).getTime() + 3600 * 1000).toISOString().slice(0, 10);

/** ISO -> "31/12/2026" (fuso do telemóvel) */
export function dataCurta(iso) {
  const d = new Date(iso);
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** "31/12/2026" -> "2026-12-31"; null se a data não existir */
export function lerData(texto) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto);
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(iso) ? iso : null;
}

/** Data e hora no fuso do telemóvel -> ISO; null se for inválida ou no futuro */
export function lerDataHora(data, horaTexto) {
  const dia = lerData(data);
  const h = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(horaTexto);
  if (!dia || !h) return null;
  const [a, m, d] = dia.split('-').map(Number);
  const quando = new Date(a, m - 1, d, Number(h[1]), Number(h[2]));
  return quando.getTime() <= Date.now() ? quando.toISOString() : null;
}

export const mascaraData = (t) => {
  const d = t.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
};

export const mascaraHora = (t) => {
  const d = t.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
};
