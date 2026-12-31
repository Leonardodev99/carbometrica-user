import { Redirect, router } from 'expo-router';
import { criarConsumo } from '../api/consumos';
import { comSessao, obterUtilizador } from '../auth/sessao';
import EcraRegistar from '../screens/EcraRegistar';

export default function Registar() {
  if (!obterUtilizador()) return <Redirect href="/entrada" />;

  async function guardar(corpo) {
    try {
      return await comSessao((token) => criarConsumo(token, corpo));
    } catch (e) {
      if (e.status === 401) router.replace('/entrada');
      throw e;
    }
  }

  return <EcraRegistar onGuardar={guardar} onVoltar={() => router.dismissTo('/hoje')} />;
}
