import { router, useLocalSearchParams } from 'expo-router';
import { pedirCodigoSenha } from '../auth/sessao';
import EcraRecuperar from '../screens/EcraRecuperar';

export default function RecuperarSenha() {
  const { email } = useLocalSearchParams();

  async function aoPedir(endereco) {
    await pedirCodigoSenha(endereco);
    router.push({ pathname: '/redefinir-senha', params: { email: endereco } });
  }

  return (
    <EcraRecuperar
      emailInicial={email}
      onPedir={aoPedir}
      onVoltar={() => router.dismissTo('/entrada')}
    />
  );
}
