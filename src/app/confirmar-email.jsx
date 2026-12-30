import { router } from 'expo-router';
import Provisorio from '../components/Provisorio';

export default function ConfirmarEmail() {
  return <Provisorio titulo="Confirmar email" botao="Voltar ao login" onPress={() => router.dismissTo('/entrada')} />;
}
