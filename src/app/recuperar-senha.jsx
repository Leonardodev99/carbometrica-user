import { router } from 'expo-router';
import Provisorio from '../components/Provisorio';

export default function RecuperarSenha() {
  return <Provisorio titulo="Recuperar senha" botao="Voltar ao login" onPress={() => router.dismissTo('/entrada')} />;
}
