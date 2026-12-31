import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { historicoDeVinculos } from '../api/vinculos';
import { comSessao, obterUtilizador } from '../auth/sessao';
import Opcoes from '../components/Opcoes';
import Pagina from '../components/Pagina';
import lista from '../components/registar/estilosLista';
import { cores } from '../theme/cores';
import { dataCurta, hora } from '../utils/formato';

const TIPOS = [
  ['', 'Tudo'],
  ['convite', 'Convites'],
  ['aceite', 'Aceites'],
  ['recusado', 'Recusados'],
  ['cancelado', 'Cancelados'],
  ['terminado', 'Terminados'],
];

function frase({ tipo, feito_por_mim: eu, outro: { nome } }) {
  return {
    convite: eu ? `Convidaste ${nome}` : `${nome} convidou-te`,
    aceite: eu ? `Aceitaste o convite de ${nome}` : `${nome} aceitou o teu convite`,
    recusado: eu ? `Recusaste o convite de ${nome}` : `${nome} recusou o teu convite`,
    cancelado: eu ? `Cancelaste o convite a ${nome}` : `${nome} cancelou o convite`,
    terminado: eu ? `Terminaste o vínculo com ${nome}` : `${nome} terminou o vínculo`,
  }[tipo];
}

export default function HistoricoVinculos() {
  const [tipo, setTipo] = useState('');
  const [estado, setEstado] = useState({ dados: null, pagina: 0, paginas: 0, erro: null });
  const pedido = useRef(0);

  const carregar = useCallback(
    async (page = 1, anteriores = []) => {
      const atual = ++pedido.current;
      try {
        const r = await comSessao((t) => historicoDeVinculos(t, { tipo: tipo || undefined, page }));
        if (atual === pedido.current) {
          setEstado({ dados: [...anteriores, ...r.dados], pagina: r.pagina, paginas: r.paginas, erro: null });
        }
      } catch (e) {
        if (atual !== pedido.current) return;
        if (e.status === 401) router.replace('/entrada');
        else setEstado((s) => ({ ...s, erro: e.message }));
      }
    },
    [tipo]
  );

  useEffect(() => {
    if (!obterUtilizador()) return;
    setEstado({ dados: null, pagina: 0, paginas: 0, erro: null });
    carregar();
  }, [carregar]);

  if (!obterUtilizador()) return <Redirect href="/entrada" />;

  return (
    <Pagina titulo="Histórico de vínculos" onVoltar={() => (router.canGoBack() ? router.back() : router.replace('/nutricionista'))}>
      <Opcoes opcoes={TIPOS} valor={tipo} onMudar={setTipo} />
      <View style={estilos.lista}>
        {estado.erro && (
          <Pressable onPress={() => carregar()} accessibilityRole="button">
            <Text style={lista.erro}>{estado.erro} Toca para tentar novamente.</Text>
          </Pressable>
        )}
        {!estado.dados && !estado.erro && <ActivityIndicator color={cores.azul} />}
        {estado.dados?.length === 0 && <Text style={lista.suave}>Sem acontecimentos.</Text>}
        {estado.dados?.map((e) => (
          <View key={e.id} style={lista.item}>
            <View style={lista.flex}>
              <Text style={lista.nome}>{frase(e)}</Text>
              <Text style={lista.suave}>
                {dataCurta(e.criado_em)} às {hora(e.criado_em)}
              </Text>
            </View>
          </View>
        ))}
        {estado.pagina < estado.paginas && (
          <Pressable onPress={() => carregar(estado.pagina + 1, estado.dados)} accessibilityRole="button">
            <Text style={lista.ligacao}>Carregar mais</Text>
          </Pressable>
        )}
      </View>
    </Pagina>
  );
}

const estilos = StyleSheet.create({ lista: { marginTop: 12 } });
