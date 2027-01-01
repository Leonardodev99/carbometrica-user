import * as api from '../api/auth';
import { ErroApi } from '../api/erros';
import { apagarRefreshToken, guardarRefreshToken, lerRefreshToken } from './armazenamento';

// O token de acesso fica só em memória
let tokenAcesso = null;
let utilizadorAtual = null;

export const obterUtilizador = () => utilizadorAtual;

async function limparSessao() {
  await apagarRefreshToken();
  tokenAcesso = null;
  utilizadorAtual = null;
}

// Uma só renovação "em voo" (secção 2.3): dois refresh com o mesmo token terminam a sessão
let renovacao = null;
function renovar() {
  renovacao ??= (async () => {
    try {
      const guardado = await lerRefreshToken();
      if (!guardado) throw new ErroApi(401, { erro: 'Sessão inválida ou expirada. Entra novamente' });
      const par = await api.refresh(guardado);
      await guardarRefreshToken(par.refresh_token); // cada refresh token só serve uma vez
      tokenAcesso = par.token;
    } catch (e) {
      if (e.status === 401) await limparSessao();
      throw e;
    } finally {
      renovacao = null;
    }
  })();
  return renovacao;
}

/**
 * Faz um pedido autenticado. Em caso de 401, renova o token e repete uma vez.
 * @param {(token: string) => Promise<any>} pedido
 */
export async function comSessao(pedido) {
  const usado = tokenAcesso;
  try {
    return await pedido(usado);
  } catch (e) {
    if (e.status !== 401) throw e;
    if (usado === tokenAcesso) await renovar(); // outro pedido pode já ter renovado
    return pedido(tokenAcesso);
  }
}

// A confirmação não abre sessão (secção 2.1). A senha fica só em memória,
// o tempo necessário para fazer o login logo a seguir.
let pendente = null;
export const guardarLoginPendente = (email, senha) => {
  pendente = { email, senha };
};
export const limparLoginPendente = () => {
  pendente = null;
};

export async function registar(nome, email, senha) {
  await api.registar(nome, email, senha);
  guardarLoginPendente(email, senha);
}

export const pedirCodigoSenha = (email) => api.esqueciSenha(email);
export const redefinirSenha = (email, codigo, novaSenha) =>
  api.redefinirSenha(email, codigo, novaSenha);

export const reenviarCodigo = (email) => api.reenviarConfirmacao(email);

/** true = sessão aberta; false = confirmado, mas é preciso fazer login. */
export async function confirmarEmail(email, codigo) {
  await api.confirmarEmail(email, codigo);
  const guardado = pendente;
  pendente = null;
  if (guardado?.email !== email) return false;
  try {
    await entrar(email, guardado.senha);
    return true;
  } catch {
    return false; // o código já foi usado: seguimos para o login
  }
}

/** Devolve o utilizador. Lança ErroApi ou ErroRede. */
export async function entrar(email, senha) {
  const resposta = await api.login(email, senha);

  // A API deixa entrar qualquer papel: esta app é só para "usuario" (secção 2.2)
  if (resposta.usuario.papel !== 'usuario') {
    api.logout(resposta.refresh_token).catch(() => {});
    const app =
      resposta.usuario.papel === 'nutricionista'
        ? 'Esta conta é de nutricionista. Usa a app do nutricionista.'
        : 'Esta conta é de administrador. Usa o portal do administrador.';
    throw new Error(app);
  }

  await guardarRefreshToken(resposta.refresh_token);
  tokenAcesso = resposta.token;
  utilizadorAtual = resposta.usuario;
  return utilizadorAtual;
}

/** Usado no arranque. null = precisa de fazer login. */
export async function restaurarSessao() {
  if (!(await lerRefreshToken())) return null;
  try {
    await renovar();
    utilizadorAtual = await api.eu(tokenAcesso);
    return utilizadorAtual;
  } catch (e) {
    if (e.status !== 401) throw e;
    return null;
  }
}

export async function sair() {
  const guardado = await lerRefreshToken();
  // Sem rede, saímos na mesma neste aparelho
  if (guardado) await api.logout(guardado).catch(() => {});
  await limparSessao();
}

// --- A minha conta ---

/** GET /auth/me: atualiza os dados da pessoa em memória */
export async function atualizarUtilizador() {
  utilizadorAtual = await comSessao(api.eu);
  return utilizadorAtual;
}

/** A resposta traz um par novo, que substitui o atual (secção 2.4) */
export async function mudarSenha(senhaAtual, novaSenha) {
  const par = await comSessao((t) => api.mudarSenha(t, senhaAtual, novaSenha));
  await guardarRefreshToken(par.refresh_token);
  tokenAcesso = par.token;
}

export async function sairDeTodos() {
  await comSessao(api.logoutTodos);
  await limparSessao();
}

export async function apagarConta() {
  await comSessao(api.apagarConta);
  await limparSessao();
}
