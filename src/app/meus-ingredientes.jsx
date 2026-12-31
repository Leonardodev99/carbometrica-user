import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { listarIngredientes } from '../api/ingredientes';
import { comSessao, obterUtilizador } from '../auth/sessao';
import Botao from '../components/Botao';
import Opcoes from '../components/Opcoes';
import Pagina from '../components/Pagina';
import lista from '../components/registar/estilosLista';
import { cores } from '../theme/cores';
import { gramas } from '../utils/formato';
import { NOME_ESTADO } from '../utils/ingredientes';

export default function MeusIngredientes() {
  const [status, setStatus] = useState('pendente');
  const [estado, setEstado] = useState({ dados: null, pagina: 0, paginas: 0, erro: null });
  const pedido = useRef(0);

  const carregar = useCallback(
    async (page = 1, anteriores = []) => {
      const atual = ++pedido.current;
      try {
        const r = await comSessao((t) => listarIngredientes(t, { status, page }));
        if (atual === pedido.current) {
          setEstado({ dados: [...anteriores, ...r.dados], pagina: r.pagina, paginas: r.paginas, erro: null });
        }
      } catch (e) {
        if (atual !== pedido.current) return;
        if (e.status === 401) router.replace('/entrada');
        else setEstado((s) => ({ ...s, erro: e.message }));
      }
    },
    [status]
  );

  useFocusEffect(
    useCallback(() => {
      if (obterUtilizador()) carregar();
    }, [carregar])
  );

  if (!obterUtilizador()) return <Redirect href="/entrada" />;

  function mudar(novo) {
    if (novo === status) return;
    pedido.current++;
    setEstado({ dados: null, pagina: 0, paginas: 0, erro: null });
    setStatus(novo);
  }

  return (
    <Pagina titulo="Os meus ingredientes" onVoltar={() => (router.canGoBack() ? router.back() : router.replace('/ingredientes'))}>
      <Opcoes cheio opcoes={[['pendente', 'Pendentes'], ['rejeitado', 'Rejeitados']]} valor={status} onMudar={mudar} />
      {estado.erro && (
        <Pressable onPress={() => carregar()} accessibilityRole="button">
          <Text style={lista.erro}>{estado.erro} Toca para tentar novamente.</Text>
        </Pressable>
      )}
      {!estado.dados && !estado.erro && <ActivityIndicator color={cores.azul} />}
      {estado.dados?.length === 0 && (
        <Text style={lista.suave}>
          {status === 'pendente' ? 'Não tens ingredientes à espera de aprovação.' : 'Não tens ingredientes rejeitados.'}
        </Text>
      )}
      {estado.dados?.map((i) => (
        <Pressable
          key={i.id}
          onPress={() => router.push({ pathname: '/ingrediente', params: { id: i.id } })}
          style={lista.item}
          accessibilityRole="button"
        >
          <View style={lista.flex}>
            <Text style={lista.nome}>{i.nome_principal}</Text>
            <Text style={lista.suave}>
              {NOME_ESTADO[i.estado]} · {gramas(i.carbo_100g)} g por 100 g
            </Text>
            {i.motivo_rejeicao && <Text style={lista.erro}>{i.motivo_rejeicao}</Text>}
          </View>
        </Pressable>
      ))}
      {estado.pagina < estado.paginas && (
        <Pressable onPress={() => carregar(estado.pagina + 1, estado.dados)} accessibilityRole="button">
          <Text style={lista.ligacao}>Carregar mais</Text>
        </Pressable>
      )}
      <Botao titulo="Propor ingrediente" onPress={() => router.push('/ingrediente-propor')} />
    </Pagina>
  );
}
