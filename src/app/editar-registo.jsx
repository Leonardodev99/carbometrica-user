import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { apagarConsumo, atualizarConsumo, obterConsumo } from '../api/consumos';
import { comSessao, obterUtilizador } from '../auth/sessao';
import Provisorio from '../components/Provisorio';
import EcraEditarRegisto from '../screens/EcraEditarRegisto';
import { cores } from '../theme/cores';

const voltar = () => (router.canGoBack() ? router.back() : router.replace('/historico'));

export default function EditarRegisto() {
  const { id } = useLocalSearchParams();
  const [estado, setEstado] = useState({ registo: null, erro: null });

  const carregar = useCallback(async () => {
    setEstado({ registo: null, erro: null });
    try {
      setEstado({ registo: await comSessao((t) => obterConsumo(t, id)), erro: null });
    } catch (e) {
      if (e.status === 401) router.replace('/entrada');
      else setEstado({ registo: null, erro: e });
    }
  }, [id]);

  useEffect(() => {
    if (obterUtilizador()) carregar();
  }, [carregar]);

  if (!obterUtilizador()) return <Redirect href="/entrada" />;
  if (!id) return <Redirect href="/historico" />;

  if (estado.erro) {
    const sumiu = estado.erro.status === 404;
    return (
      <Provisorio
        titulo={estado.erro.message}
        texto={sumiu ? 'Pode já ter sido apagado.' : ''}
        botao={sumiu ? 'Voltar ao histórico' : 'Tentar novamente'}
        onPress={sumiu ? voltar : carregar}
      />
    );
  }
  if (!estado.registo) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: cores.fundo }}>
        <ActivityIndicator size="large" color={cores.azul} />
      </View>
    );
  }

  async function executar(pedido) {
    try {
      await comSessao(pedido);
      voltar();
    } catch (e) {
      if (e.status === 401) router.replace('/entrada');
      else if (e.status === 404) voltar(); // já não existe: atualizar a lista
      else throw e;
    }
  }

  return (
    <EcraEditarRegisto
      registo={estado.registo}
      onGuardar={(corpo) => executar((t) => atualizarConsumo(t, id, corpo))}
      onApagar={() => executar((t) => apagarConsumo(t, id))}
      onVoltar={voltar}
    />
  );
}
