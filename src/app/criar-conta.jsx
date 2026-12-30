import { router } from 'expo-router';
import { registar } from '../auth/sessao';
import EcraRegisto from '../screens/EcraRegisto';

export default function CriarConta() {
  async function aoRegistar(nome, email, senha) {
    await registar(nome, email, senha);
    router.push({ pathname: '/confirmar-email', params: { email, novo: '1' } });
  }

  return <EcraRegisto onRegistar={aoRegistar} onVoltar={() => router.dismissTo('/entrada')} />;
}
