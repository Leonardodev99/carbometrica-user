import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import * as api from '../api/receitas';
import { comSessao, obterUtilizador } from '../auth/sessao';
import Provisorio from '../components/Provisorio';
import EcraReceita from '../screens/EcraReceita';
import { cores } from '../theme/cores';

const voltar = () => (router.canGoBack() ? router.back() : router.replace('/receitas'));

export default function Receita() {
  const { id } = useLocalSearchParams();
  const [estado, setEstado] = useState({ receita: null, erro: null });

  const carregar = useCallback(async () => {
    try {
      setEstado({ receita: await comSessao((t) => api.obterReceita(t, id)), erro: null });
    } catch (e) {
      if (e.status === 401) router.replace('/entrada');
      else setEstado({ receita: null, erro: e });
    }
  }, [id]);

  // Volta a pedir depois de editar
  useFocusEffect(
    useCallback(() => {
      if (obterUtilizador()) carregar();
    }, [carregar])
  );

  const utilizador = obterUtilizador();
  if (!utilizador) return <Redirect href="/entrada" />;
  if (!id) return <Redirect href="/receitas" />;

  if (estado.erro) {
    const sumiu = estado.erro.status === 404;
    return (
      <Provisorio
        titulo={estado.erro.message}
        texto={sumiu ? 'Pode ter sido apagada ou deixado de ser pública.' : ''}
        botao={sumiu ? 'Voltar' : 'Tentar novamente'}
        onPress={sumiu ? voltar : carregar}
      />
    );
  }
  if (!estado.receita || estado.receita.id !== id) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: cores.fundo }}>
        <ActivityIndicator size="large" color={cores.azul} />
      </View>
    );
  }

  const pedir = (funcao, ...args) => comSessao((t) => funcao(t, id, ...args));
  const depoisRecarregar = async (funcao, ...args) => {
    await pedir(funcao, ...args);
    await carregar();
  };

  const acoes = {
    registar: () => router.push({ pathname: '/registar', params: { receitaId: id } }),
    editar: () => router.push({ pathname: '/receita-editar', params: { id } }),
    publicar: () => depoisRecarregar(api.publicarReceita),
    pedirRevisao: () => depoisRecarregar(api.pedirRevisao),
    denunciar: (motivo) => pedir(api.denunciarReceita, motivo),
    duplicar: async () => {
      const copia = await pedir(api.duplicarReceita);
      router.replace({ pathname: '/receita', params: { id: copia.id } });
    },
    apagar: async () => {
      await pedir(api.apagarReceita);
      voltar();
    },
  };

  return (
    <EcraReceita
      key={id}
      receita={estado.receita}
      minha={estado.receita.usuario_id === utilizador.id}
      acoes={acoes}
      onVoltar={voltar}
    />
  );
}
