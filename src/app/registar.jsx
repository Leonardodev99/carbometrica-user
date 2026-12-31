import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { criarConsumo } from '../api/consumos';
import { obterReceita } from '../api/receitas';
import { comSessao, obterUtilizador } from '../auth/sessao';
import EcraRegistar from '../screens/EcraRegistar';
import { cores } from '../theme/cores';

export default function Registar() {
  const { receitaId } = useLocalSearchParams();
  // undefined = ainda a pedir a receita que veio do detalhe
  const [receita, setReceita] = useState(receitaId ? undefined : null);

  useEffect(() => {
    if (!receitaId || !obterUtilizador()) return;
    comSessao((t) => obterReceita(t, receitaId)).then(setReceita, () => setReceita(null));
  }, [receitaId]);

  if (!obterUtilizador()) return <Redirect href="/entrada" />;
  if (receita === undefined) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: cores.fundo }}>
        <ActivityIndicator size="large" color={cores.azul} />
      </View>
    );
  }

  async function guardar(corpo) {
    try {
      return await comSessao((token) => criarConsumo(token, corpo));
    } catch (e) {
      if (e.status === 401) router.replace('/entrada');
      throw e;
    }
  }

  return (
    <EcraRegistar
      receitaInicial={receita}
      onGuardar={guardar}
      onVoltar={() => (router.canGoBack() ? router.back() : router.replace('/hoje'))}
      onConcluir={() => router.dismissTo('/hoje')}
    />
  );
}
