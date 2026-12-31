import * as ImagePicker from 'expo-image-picker';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import * as api from '../api/receitas';
import { comSessao, obterUtilizador } from '../auth/sessao';
import Provisorio from '../components/Provisorio';
import EcraEditarReceita from '../screens/EcraEditarReceita';
import { cores } from '../theme/cores';

const voltar = () => (router.canGoBack() ? router.back() : router.replace('/receitas'));

export default function EditarReceita() {
  const { id } = useLocalSearchParams();
  const [estado, setEstado] = useState({ receita: null, erro: null });

  const carregar = useCallback(async () => {
    if (!id) return;
    try {
      setEstado({ receita: await comSessao((t) => api.obterReceita(t, id)), erro: null });
    } catch (e) {
      if (e.status === 401) router.replace('/entrada');
      else setEstado((s) => ({ ...s, erro: e.message }));
    }
  }, [id]);

  useEffect(() => {
    if (obterUtilizador()) carregar();
  }, [carregar]);

  if (!obterUtilizador()) return <Redirect href="/entrada" />;
  if (id && !estado.receita) {
    if (estado.erro) {
      return <Provisorio titulo={estado.erro} texto="" botao="Voltar" onPress={voltar} />;
    }
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: cores.fundo }}>
        <ActivityIndicator size="large" color={cores.azul} />
      </View>
    );
  }

  const pedir = async (funcao, ...args) => {
    await comSessao((t) => funcao(t, id, ...args));
    await carregar(); // os totais são recalculados pelo servidor
  };

  const acoes = {
    async guardar(campos) {
      if (id) return pedir(api.atualizarReceita, campos);
      const nova = await comSessao((t) => api.criarReceita(t, campos));
      router.replace({ pathname: '/receita-editar', params: { id: nova.id } });
    },
    adicionarItem: (item) => pedir(api.adicionarItem, item),
    atualizarItem: (itemId, dados) => pedir(api.atualizarItem, itemId, dados),
    removerItem: (itemId) => pedir(api.removerItem, itemId),
    async escolherFoto() {
      // quality reduz o ficheiro antes de enviar (limite de 5 MB)
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6, allowsEditing: true });
      if (r.canceled) return;
      const { uri, mimeType = 'image/jpeg', fileName, fileSize } = r.assets[0];
      await pedir(api.enviarImagem, { uri, type: mimeType, name: fileName ?? 'foto.jpg', size: fileSize });
    },
    apagarFoto: () => pedir(api.apagarImagem),
  };

  return <EcraEditarReceita key={id ?? 'nova'} receita={id ? estado.receita : null} acoes={acoes} onVoltar={voltar} />;
}
