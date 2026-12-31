import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { listarCategorias, listarIngredientes, pesquisarIngredientes } from '../api/ingredientes';
import { comSessao, obterUtilizador } from '../auth/sessao';
import Botao from '../components/Botao';
import CampoTexto from '../components/CampoTexto';
import Opcoes from '../components/Opcoes';
import Pagina from '../components/Pagina';
import lista from '../components/registar/estilosLista';
import usePesquisa from '../components/registar/usePesquisa';
import { cores } from '../theme/cores';
import { gramas } from '../utils/formato';
import { ESTADOS, NOME_ESTADO } from '../utils/ingredientes';

export default function Ingredientes() {
  const [texto, setTexto] = useState('');
  const [verFiltros, setVerFiltros] = useState(false);
  const [categoria, setCategoria] = useState('');
  const [estado, setEstado] = useState('');
  const [origem, setOrigem] = useState('');
  const [categorias, setCategorias] = useState([]);
  const [extra, setExtra] = useState({ base: null, itens: [], pagina: 1, erro: null });

  const filtros = useCallback(
    () => ({
      categoria_id: categoria || undefined,
      estado: estado || undefined,
      origem_angola: origem ? origem === 'sim' : undefined,
    }),
    [categoria, estado, origem]
  );
  // com texto a API devolve um array; sem texto, uma lista paginada
  const pesquisar = useCallback(
    async (q) => {
      if (!q) return comSessao((t) => listarIngredientes(t, filtros()));
      const dados = await comSessao((t) => pesquisarIngredientes(t, q, filtros()));
      return { dados, pagina: 1, paginas: 1 };
    },
    [filtros]
  );
  const { dados, erro, aCarregar, repetir } = usePesquisa(pesquisar, texto);

  useEffect(() => {
    if (!obterUtilizador() || !verFiltros || categorias.length) return;
    comSessao(listarCategorias).then(
      (r) => setCategorias(r.dados),
      () => {} // sem categorias, os outros filtros continuam a funcionar
    );
  }, [verFiltros, categorias.length]);

  if (!obterUtilizador()) return <Redirect href="/entrada" />;

  const mais = extra.base === dados ? extra : { base: dados, itens: [], pagina: 1, erro: null };
  async function carregarMais() {
    try {
      const r = await comSessao((t) => listarIngredientes(t, { ...filtros(), page: mais.pagina + 1 }));
      setExtra({ base: dados, itens: [...mais.itens, ...r.dados], pagina: r.pagina, erro: null });
    } catch (e) {
      setExtra({ ...mais, erro: e.message });
    }
  }

  const ativos = [categoria, estado, origem].filter(Boolean).length;
  const todos = [...(dados?.dados ?? []), ...mais.itens];

  return (
    <Pagina titulo="Ingredientes" onVoltar={() => (router.canGoBack() ? router.back() : router.replace('/receitas'))}>
      <View style={estilos.acoes}>
        <View style={estilos.flex}>
          <Botao titulo="Propor ingrediente" onPress={() => router.push('/ingrediente-propor')} />
        </View>
        <Pressable onPress={() => router.push('/meus-ingredientes')} style={estilos.secundario} accessibilityRole="button">
          <Text style={estilos.ligacao}>Os meus</Text>
        </Pressable>
      </View>
      <CampoTexto rotulo="Procurar pelo nome" value={texto} onChangeText={setTexto} placeholder="Ex.: mandioca" />
      <Pressable onPress={() => setVerFiltros((v) => !v)} style={estilos.alvo} accessibilityRole="button">
        <Text style={estilos.ligacao}>
          {verFiltros ? 'Esconder filtros' : 'Filtros'}
          {ativos ? ` (${ativos})` : ''}
        </Text>
      </Pressable>
      {verFiltros && (
        <>
          <Text style={estilos.rotulo}>Categoria</Text>
          <Opcoes opcoes={[['', 'Todas'], ...categorias.map((c) => [c.id, c.nome])]} valor={categoria} onMudar={setCategoria} />
          <Text style={estilos.rotulo}>Estado</Text>
          <Opcoes opcoes={[['', 'Todos'], ...ESTADOS]} valor={estado} onMudar={setEstado} />
          <Text style={estilos.rotulo}>Origem</Text>
          <Opcoes opcoes={[['', 'Todas'], ['sim', 'De Angola'], ['nao', 'Outra']]} valor={origem} onMudar={setOrigem} />
        </>
      )}

      {erro && (
        <Pressable onPress={repetir} accessibilityRole="button">
          <Text style={lista.erro}>{erro} Toca para tentar novamente.</Text>
        </Pressable>
      )}
      {aCarregar && <ActivityIndicator color={cores.azul} />}
      {!aCarregar && !erro && todos.length === 0 && <Text style={lista.suave}>Nenhum ingrediente encontrado.</Text>}
      {!aCarregar &&
        todos.map((i) => (
          <Pressable
            key={i.id}
            onPress={() => router.push({ pathname: '/ingrediente', params: { id: i.id } })}
            style={lista.item}
            accessibilityRole="button"
          >
            <View style={lista.flex}>
              <Text style={lista.nome}>{i.nome_principal}</Text>
              <Text style={lista.suave}>
                {NOME_ESTADO[i.estado]} · {gramas(i.carbo_100g)} g por 100 g{i.origem_angola ? ' · Angola' : ''}
              </Text>
            </View>
          </Pressable>
        ))}
      {!aCarregar && dados && mais.pagina < dados.paginas && (
        <Pressable onPress={carregarMais} accessibilityRole="button">
          <Text style={lista.ligacao}>Carregar mais</Text>
        </Pressable>
      )}
      {mais.erro && <Text style={lista.erro}>{mais.erro}</Text>}
    </Pagina>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  acoes: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  secundario: { minHeight: 52, paddingHorizontal: 18, borderRadius: 12, borderWidth: 1.5, borderColor: cores.azul, justifyContent: 'center' },
  alvo: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', marginTop: -8 },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 15 },
  rotulo: { fontSize: 14, fontWeight: '700', color: cores.texto, marginBottom: 6 },
});
