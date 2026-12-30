import { router } from 'expo-router';
import Provisorio from '../components/Provisorio';

export default function Registar() {
  return <Provisorio titulo="Registar refeição" botao="Voltar" onPress={() => router.dismissTo('/hoje')} />;
}
