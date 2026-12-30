import { useEffect, useRef, useState } from 'react';
import Botao from '../components/Botao';
import CampoCodigo from '../components/CampoCodigo';
import CampoTexto from '../components/CampoTexto';
import Formulario from '../components/Formulario';
import Ligacao from '../components/Ligacao';

const ESPERA_REENVIO_S = 60;

export default function EcraNovaSenha({ email, onRedefinir, onReenviar, onVoltar }) {
  const [codigo, setCodigo] = useState('');
  const [senha, setSenha] = useState('');
  const [repetir, setRepetir] = useState('');
  const [erros, setErros] = useState({});
  const [erroApi, setErroApi] = useState(null);
  const [aCarregar, setACarregar] = useState(false);
  const [espera, setEspera] = useState(ESPERA_REENVIO_S);
  const emCurso = useRef(false);
  const campoSenha = useRef(null);
  const campoRepetir = useRef(null);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  async function submeter() {
    if (emCurso.current) return;
    const novos = {};
    if (codigo.length !== 6) novos.codigo = 'O código tem 6 dígitos';
    if (senha.length < 8 || senha.length > 72) novos.senha = 'A senha deve ter entre 8 e 72 caracteres';
    if (repetir !== senha) novos.repetir = 'As senhas não são iguais';
    setErros(novos);
    setErroApi(null);
    if (Object.keys(novos).length) return;

    emCurso.current = true;
    setACarregar(true);
    try {
      await onRedefinir(codigo, senha);
    } catch (e) {
      setErroApi(e);
    } finally {
      emCurso.current = false;
      setACarregar(false);
    }
  }

  async function reenviar() {
    setErroApi(null);
    setEspera(ESPERA_REENVIO_S);
    try {
      await onReenviar();
      setCodigo('');
    } catch (e) {
      setEspera(0);
      setErroApi(e);
    }
  }

  return (
    <Formulario
      titulo="Nova senha"
      subtitulo={`Se existir uma conta com ${email}, enviámos um código de 6 dígitos. É válido durante 15 minutos.`}
      erro={erroApi?.message ?? erros.codigo}
      detalhes={erroApi?.detalhes}
    >
      <CampoCodigo
        value={codigo}
        onChangeText={(t) => {
          const digitos = t.replace(/\D/g, '').slice(0, 6);
          setCodigo(digitos);
          if (digitos.length === 6) campoSenha.current?.focus();
        }}
        autoFocus
      />
      <CampoTexto
        ref={campoSenha}
        rotulo="Nova senha (mínimo 8 caracteres)"
        senha
        value={senha}
        onChangeText={setSenha}
        erro={erros.senha}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        onSubmitEditing={() => campoRepetir.current?.focus()}
      />
      <CampoTexto
        ref={campoRepetir}
        rotulo="Repetir nova senha"
        senha
        value={repetir}
        onChangeText={setRepetir}
        erro={erros.repetir}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={submeter}
      />
      <Botao titulo="Alterar senha" aCarregar={aCarregar} onPress={submeter} />
      <Ligacao
        titulo={espera > 0 ? `Reenviar código dentro de ${espera} s` : 'Reenviar código'}
        onPress={reenviar}
        desativada={espera > 0 || aCarregar}
      />
      <Ligacao titulo="Voltar" onPress={onVoltar} />
    </Formulario>
  );
}
