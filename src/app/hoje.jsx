import { router } from 'expo-router';
import Provisorio from '../components/Provisorio';
import { obterUtilizador, sair } from '../auth/sessao';

export default function Hoje() {
  async function terminar() {
    await sair();
    router.replace('/entrada');
  }

  return <Provisorio titulo={`Olá, ${obterUtilizador()?.nome ?? ''}`} botao="Sair" onPress={terminar} />;
}
