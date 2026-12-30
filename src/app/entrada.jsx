import { router } from 'expo-router';
import { entrar } from '../auth/sessao';
import EcraLogin from '../screens/EcraLogin';

export default function Entrada() {
  async function aoEntrar(email, senha) {
    try {
      await entrar(email, senha);
      router.replace('/hoje');
    } catch (e) {
      // Senha certa mas email por confirmar: levar ao ecrã do código
      if (e.codigo !== 'EMAIL_NAO_CONFIRMADO') throw e;
      router.push({ pathname: '/confirmar-email', params: { email } });
    }
  }

  return (
    <EcraLogin
      onEntrar={aoEntrar}
      onEsqueciSenha={() => router.push('/recuperar-senha')}
      onCriarConta={() => router.push('/criar-conta')}
    />
  );
}
