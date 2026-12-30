import { router } from 'expo-router';
import Provisorio from '../components/Provisorio';

export default function CriarConta() {
  return <Provisorio titulo="Criar conta" botao="Voltar ao login" onPress={() => router.dismissTo('/entrada')} />;
}
