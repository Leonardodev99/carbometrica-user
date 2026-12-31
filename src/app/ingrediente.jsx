import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { apagarIngrediente, obterIngrediente } from '../api/ingredientes';
import { comSessao, obterUtilizador } from '../auth/sessao';
import Carregar from '../components/Carregar';
import Provisorio from '../components/Provisorio';
import EcraIngrediente from '../screens/EcraIngrediente';

const voltar = () => (router.canGoBack() ? router.back() : router.replace('/ingredientes'));

export default function Ingrediente() {
  const { id } = useLocalSearchParams();
  const [estado, setEstado] = useState({ ingrediente: null, erro: null });

  const carregar = useCallback(async () => {
    try {
      setEstado({ ingrediente: await comSessao((t) => obterIngrediente(t, id)), erro: null });
    } catch (e) {
      if (e.status === 401) router.replace('/entrada');
      else setEstado({ ingrediente: null, erro: e });
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      if (obterUtilizador()) carregar();
    }, [carregar])
  );

  if (!obterUtilizador()) return <Redirect href="/entrada" />;
  if (!id) return <Redirect href="/ingredientes" />;
  if (estado.erro) {
    const sumiu = estado.erro.status === 404;
    return (
      <Provisorio
        titulo={estado.erro.message}
        texto=""
        botao={sumiu ? 'Voltar' : 'Tentar novamente'}
        onPress={sumiu ? voltar : carregar}
      />
    );
  }
  if (!estado.ingrediente) return <Carregar />;

  return (
    <EcraIngrediente
      ingrediente={estado.ingrediente}
      onEditar={() => router.push({ pathname: '/ingrediente-propor', params: { id } })}
      onApagar={async () => {
        await comSessao((t) => apagarIngrediente(t, id));
        voltar();
      }}
      onVoltar={voltar}
    />
  );
}
