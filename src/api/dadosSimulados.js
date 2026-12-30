// Dados de teste dos mocks, por conta. Contas sem entrada = sem perfil e sem consumos.
export const PERFIS = {
  'ana@exemplo.com': { tipo_diabetes: 'tipo_2', meta_carbo_dia_g: 200, meta_carbo_refeicao_g: 60, peso_kg: 70, definido_por: 'medico' },
  'bia@exemplo.com': { tipo_diabetes: 'tipo_1', meta_carbo_dia_g: 130, meta_carbo_refeicao_g: 45, peso_kg: 62, definido_por: 'proprio' },
};

// [refeição, hora de Angola, gramas, nome da receita (null = alimento avulso)]
export const CONSUMOS = {
  'ana@exemplo.com': [
    ['pequeno_almoco', '07:30', 34, 'Papa de aveia com banana'],
    ['almoco', '12:30', 56, 'Arroz da Ana'],
    ['almoco', '12:40', 15, null],
  ],
  'bia@exemplo.com': [
    ['pequeno_almoco', '07:00', 42, null],
    ['almoco', '12:15', 68, 'Funge com feijão'],
    ['lanche', '13:00', 33, null],
  ],
};
