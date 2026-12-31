/** Atraso dos mocks (300–800 ms), para se verem os estados de carregamento. */
export const esperar = () => new Promise((r) => setTimeout(r, 300 + Math.random() * 500));

export const semAcentos = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const uuid = (grupo, n) => `${grupo}0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
