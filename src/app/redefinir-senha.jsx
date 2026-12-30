import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { pedirCodigoSenha, redefinirSenha } from '../auth/sessao';
import EcraNovaSenha from '../screens/EcraNovaSenha';

export default function RedefinirSenha() {
  const { email } = useLocalSearchParams();
  if (!email) return <Redirect href="/recuperar-senha" />;

  async function aoRedefinir(codigo, novaSenha) {
    await redefinirSenha(email, codigo, novaSenha);
    router.dismissTo({ pathname: '/entrada', params: { redefinida: '1' } });
  }

  return (
    <EcraNovaSenha
      email={email}
      onRedefinir={aoRedefinir}
      onReenviar={() => pedirCodigoSenha(email)}
      onVoltar={() => (router.canGoBack() ? router.back() : router.replace('/recuperar-senha'))}
    />
  );
}
