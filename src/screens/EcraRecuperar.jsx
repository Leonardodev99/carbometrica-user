import { useRef, useState } from 'react';
import Botao from '../components/Botao';
import CampoTexto from '../components/CampoTexto';
import Formulario from '../components/Formulario';
import Ligacao from '../components/Ligacao';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EcraRecuperar({ emailInicial = '', onPedir, onVoltar }) {
  const [email, setEmail] = useState(emailInicial);
  const [erroCampo, setErroCampo] = useState(null);
  const [erroApi, setErroApi] = useState(null);
  const [aCarregar, setACarregar] = useState(false);
  const emCurso = useRef(false);

  async function submeter() {
    if (emCurso.current) return;
    const limpo = email.trim().toLowerCase();
    const valido = EMAIL_VALIDO.test(limpo);
    setErroCampo(valido ? null : 'Escreve um email válido');
    setErroApi(null);
    if (!valido) return;

    emCurso.current = true;
    setACarregar(true);
    try {
      await onPedir(limpo);
    } catch (e) {
      setErroApi(e.message);
    } finally {
      emCurso.current = false;
      setACarregar(false);
    }
  }

  return (
    <Formulario
      titulo="Recuperar senha"
      subtitulo="Escreve o email da tua conta para receberes um código."
      erro={erroApi}
    >
      <CampoTexto
        rotulo="Email"
        value={email}
        onChangeText={setEmail}
        erro={erroCampo}
        placeholder="nome@exemplo.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="username"
        returnKeyType="send"
        onSubmitEditing={submeter}
      />
      <Botao titulo="Enviar código" aCarregar={aCarregar} onPress={submeter} />
      <Ligacao titulo="Voltar ao login" onPress={onVoltar} />
    </Formulario>
  );
}
