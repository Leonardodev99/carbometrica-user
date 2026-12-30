// API SIMULADA
import { contaDoToken } from './auth';
import { PERFIS } from './dadosSimulados';
import { ErroApi } from './erros';

const esperar = () => new Promise((r) => setTimeout(r, 300 + Math.random() * 500));

/** GET /users/:meuId/perfil (secção 3.2) */
export async function obterPerfil(token) {
  await esperar();
  const conta = contaDoToken(token);
  const perfil = PERFIS[conta.email];
  if (!perfil) throw new ErroApi(404, { erro: 'Perfil de saúde ainda não criado' });
  return { id: conta.id, usuario_id: conta.id, ...perfil, metas_definidas: true };
}
