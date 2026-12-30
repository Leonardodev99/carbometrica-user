/** Erro no formato da API: { erro, codigo?, detalhes? } (secção 1 do contrato). */
export class ErroApi extends Error {
  constructor(status, corpo = {}) {
    super(corpo.erro ?? 'Erro inesperado');
    this.status = status;
    this.codigo = corpo.codigo;
    this.detalhes = corpo.detalhes;
    this.tentarNovamenteEmS = corpo.tentar_novamente_em_s;
  }
}

/** Falha de rede: o pedido nem chegou a ter resposta. */
export class ErroRede extends Error {
  constructor() {
    super('Não foi possível ligar. Verifica a tua internet.');
  }
}
