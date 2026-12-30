import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { confirmarEmail, limparLoginPendente, reenviarCodigo } from '../auth/sessao';
import EcraCodigo from '../screens/EcraCodigo';

export default function ConfirmarEmail() {
  const { email, novo } = useLocalSearchParams();
  if (!email) return <Redirect href="/entrada" />;

  async function aoConfirmar(codigo) {
    if (await confirmarEmail(email, codigo)) {
      router.dismissAll(); // para o "voltar" não regressar ao registo
      router.replace('/hoje');
    } else {
      router.dismissTo({ pathname: '/entrada', params: { confirmado: '1' } });
    }
  }

  function voltar() {
    limparLoginPendente();
    if (router.canGoBack()) router.back();
    else router.replace('/entrada');
  }

  return (
    <EcraCodigo
      email={email}
      esperaInicial={novo === '1'}
      onConfirmar={aoConfirmar}
      onReenviar={() => reenviarCodigo(email)}
      onVoltar={voltar}
    />
  );
}
