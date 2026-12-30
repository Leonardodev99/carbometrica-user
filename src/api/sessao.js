/**
 * Arranque da sessão (simulado).
 *
 * Na ligação à API (secção 2.3 do contrato):
 *  1. ler o refresh token do expo-secure-store;
 *  2. POST /auth/refresh e guardar o par novo;
 *  3. GET /auth/me para obter o utilizador.
 * Sem token, ou com 401, devolve null. Falhas de rede lançam erro.
 *
 * @returns {Promise<null | {id: string, nome: string, email: string, papel: string}>}
 */
export async function restaurarSessao() {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return null;
}
