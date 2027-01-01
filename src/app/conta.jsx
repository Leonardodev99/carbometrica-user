import * as ImagePicker from 'expo-image-picker';
import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import * as api from '../api/auth';
import * as sessao from '../auth/sessao';
import Carregar from '../components/Carregar';
import Provisorio from '../components/Provisorio';
import EcraConta from '../screens/EcraConta';

const voltar = () => (router.canGoBack() ? router.back() : router.replace('/perfil'));
const entrada = () => router.replace('/entrada');

/** Se a sessão caiu, vai para o login; senão deixa o ecrã mostrar o erro. */
async function protegido(acao) {
  try {
    return await acao();
  } catch (e) {
    if (e.status === 401 && !sessao.obterUtilizador()) entrada();
    throw e;
  }
}

export default function Conta() {
  const [estado, setEstado] = useState({ utilizador: null, sessoes: null, erro: null });

  const carregar = useCallback(async () => {
    try {
      const [utilizador, sessoes] = await Promise.all([
        sessao.atualizarUtilizador(),
        sessao.comSessao(api.listarSessoes),
      ]);
      setEstado({ utilizador, sessoes, erro: null });
    } catch (e) {
      if (e.status === 401) entrada();
      else setEstado((s) => ({ ...s, erro: e.message }));
    }
  }, []);

  useEffect(() => {
    if (sessao.obterUtilizador()) carregar();
  }, [carregar]);

  if (!sessao.obterUtilizador()) return <Redirect href="/entrada" />;
  if (!estado.utilizador) {
    if (estado.erro) return <Provisorio titulo={estado.erro} texto="" botao="Tentar novamente" onPress={carregar} />;
    return <Carregar />;
  }

  /** Faz a ação e volta a pedir os dados */
  const agir = (acao) =>
    protegido(async () => {
      const resposta = await acao();
      await carregar();
      return resposta;
    });
  const pedir = (funcao, ...args) => agir(() => sessao.comSessao((t) => funcao(t, ...args)));

  return (
    <EcraConta
      {...estado}
      acoes={{
        mudarNome: (nome) => pedir(api.atualizarConta, { nome }),
        pedirEmail: (email) => pedir(api.atualizarConta, { email }),
        confirmarEmail: (codigo) => pedir(api.confirmarNovoEmail, codigo),
        async escolherFoto() {
          // quality reduz o ficheiro antes de enviar (limite de 5 MB)
          const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6, allowsEditing: true, aspect: [1, 1] });
          if (r.canceled) return false;
          const { uri, mimeType = 'image/jpeg', fileName, fileSize } = r.assets[0];
          await pedir(api.enviarFoto, { uri, type: mimeType, name: fileName ?? 'foto.jpg', size: fileSize });
          return true;
        },
        apagarFoto: () => pedir(api.apagarFoto),
        mudarSenha: (atual, nova) => agir(() => sessao.mudarSenha(atual, nova)),
        terminarSessao: (id) => pedir(api.terminarSessao, id),
        terminarOutras: () => pedir(api.terminarOutras),
        sair: async () => {
          await sessao.sair();
          entrada();
        },
        sairDeTodos: () => protegido(async () => {
          await sessao.sairDeTodos();
          entrada();
        }),
        apagarConta: () => protegido(async () => {
          await sessao.apagarConta();
          entrada();
        }),
      }}
      onVoltar={voltar}
    />
  );
}
