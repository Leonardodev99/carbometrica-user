import { router } from 'expo-router';
import Provisorio from '../components/Provisorio';

export default function Perfil() {
  return <Provisorio titulo="Perfil de saúde" botao="Voltar" onPress={() => router.dismissTo('/hoje')} />;
}
