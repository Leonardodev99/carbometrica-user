import { useRef, useState } from 'react';
import Botao from '../components/Botao';
import CampoTexto from '../components/CampoTexto';
import Formulario from '../components/Formulario';
import Ligacao from '../components/Ligacao';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EcraRegisto({ onRegistar, onVoltar }) {
  const [valores, setValores] = useState({ nome: '', email: '', senha: '', repetir: '' });
  const [erros, setErros] = useState({});
  const [erroApi, setErroApi] = useState(null);
  const [aCarregar, setACarregar] = useState(false);
  const emCurso = useRef(false);
  const campoEmail = useRef(null);
  const campoSenha = useRef(null);
  const campoRepetir = useRef(null);

  const mudar = (campo) => (texto) => {
    setValores((v) => ({ ...v, [campo]: texto }));
    setErros((e) => ({ ...e, [campo]: undefined }));
  };

  async function submeter() {
    if (emCurso.current) return;
    const nome = valores.nome.trim();
    const email = valores.email.trim().toLowerCase();
    const { senha, repetir } = valores;

    const novos = {};
    if (!nome) novos.nome = 'Escreve o teu nome';
    if (!EMAIL_VALIDO.test(email)) novos.email = 'Escreve um email válido';
    if (senha.length < 8 || senha.length > 72) novos.senha = 'A senha deve ter entre 8 e 72 caracteres';
    if (repetir !== senha) novos.repetir = 'As senhas não são iguais';
    setErros(novos);
    setErroApi(null);
    if (Object.keys(novos).length) return;

    emCurso.current = true;
    setACarregar(true);
    try {
      await onRegistar(nome, email, senha);
    } catch (e) {
      setErroApi(e);
    } finally {
      emCurso.current = false;
      setACarregar(false);
    }
  }

  return (
    <Formulario
      titulo="Criar conta"
      subtitulo="Vamos enviar um código para confirmar o teu email."
      erro={erroApi?.message}
      detalhes={erroApi?.detalhes}
    >
      <CampoTexto
        rotulo="Nome"
        value={valores.nome}
        onChangeText={mudar('nome')}
        erro={erros.nome}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        onSubmitEditing={() => campoEmail.current?.focus()}
      />
      <CampoTexto
        ref={campoEmail}
        rotulo="Email"
        value={valores.email}
        onChangeText={mudar('email')}
        erro={erros.email}
        placeholder="nome@exemplo.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="username"
        returnKeyType="next"
        onSubmitEditing={() => campoSenha.current?.focus()}
      />
      <CampoTexto
        ref={campoSenha}
        rotulo="Senha (mínimo 8 caracteres)"
        senha
        value={valores.senha}
        onChangeText={mudar('senha')}
        erro={erros.senha}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        onSubmitEditing={() => campoRepetir.current?.focus()}
      />
      <CampoTexto
        ref={campoRepetir}
        rotulo="Repetir senha"
        senha
        value={valores.repetir}
        onChangeText={mudar('repetir')}
        erro={erros.repetir}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={submeter}
      />
      <Botao titulo="Criar conta" aCarregar={aCarregar} onPress={submeter} />
      <Ligacao titulo="Já tenho conta" onPress={onVoltar} />
    </Formulario>
  );
}
