import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { listarReceitas } from '../../api/receitas';
import { comSessao } from '../../auth/sessao';
import { cores } from '../../theme/cores';
import { gramas, lerNumero } from '../../utils/formato';
import CampoTexto from '../CampoTexto';
import estilos from './estilosLista';
import usePesquisa from './usePesquisa';

export default function ModoReceita({ onMudar, inicial = null }) {
  const [texto, setTexto] = useState('');
  const [escolhida, setEscolhida] = useState(inicial);
  const [porcoes, setPorcoes] = useState('1');
  const [extra, setExtra] = useState({ base: null, itens: [], pagina: 1, erro: null });
  const pesquisar = useCallback((q) => comSessao((t) => listarReceitas(t, { q })), []);
  const { dados, erro, aCarregar, repetir } = usePesquisa(pesquisar, texto);

  const n = lerNumero(porcoes);
  useEffect(() => {
    onMudar(
      escolhida && n > 0
        ? {
            corpo: { receita_id: escolhida.id, porcoes_consumidas: n },
            carbo: escolhida.carbo_por_porcao_g * n,
          }
        : null
    );
  }, [escolhida, n, onMudar]);

  // Páginas seguintes só valem para a pesquisa atual
  const mais = extra.base === dados ? extra : { base: dados, itens: [], pagina: 1, erro: null };
  async function carregarMais() {
    try {
      const r = await comSessao((t) => listarReceitas(t, { q: texto.trim(), page: mais.pagina + 1 }));
      setExtra({ base: dados, itens: [...mais.itens, ...r.dados], pagina: r.pagina, erro: null });
    } catch (e) {
      setExtra({ ...mais, erro: e.message });
    }
  }

  if (escolhida) {
    return (
      <View>
        <View style={[estilos.item, estilos.escolhido]}>
          <View style={estilos.flex}>
            <Text style={estilos.nome}>{escolhida.nome}</Text>
            <Text style={estilos.suave}>{gramas(escolhida.carbo_por_porcao_g)} g por porção</Text>
          </View>
          <Pressable onPress={() => setEscolhida(null)} accessibilityRole="button">
            <Text style={estilos.ligacao}>Trocar</Text>
          </Pressable>
        </View>
        <CampoTexto
          rotulo="Porções"
          value={porcoes}
          onChangeText={setPorcoes}
          keyboardType="decimal-pad"
          erro={n > 0 ? null : 'Indica um número maior que 0'}
        />
      </View>
    );
  }

  return (
    <View>
      <CampoTexto rotulo="Procurar receita" value={texto} onChangeText={setTexto} placeholder="Ex.: funge" />
      {erro && (
        <Pressable onPress={repetir} accessibilityRole="button">
          <Text style={estilos.erro}>{erro} Toca para tentar novamente.</Text>
        </Pressable>
      )}
      {aCarregar && <ActivityIndicator color={cores.azul} />}
      {!aCarregar && dados?.total === 0 && <Text style={estilos.suave}>Nenhuma receita encontrada.</Text>}
      {!aCarregar &&
        [...(dados?.dados ?? []), ...mais.itens].map((r) => (
          <Pressable key={r.id} onPress={() => setEscolhida(r)} style={estilos.item} accessibilityRole="button">
            <View style={estilos.flex}>
              <Text style={estilos.nome}>{r.nome}</Text>
              <Text style={estilos.suave}>
                {gramas(r.carbo_por_porcao_g)} g por porção · {r.publica ? 'Pública' : 'Minha'}
              </Text>
            </View>
          </Pressable>
        ))}
      {!aCarregar && dados && mais.pagina < dados.paginas && (
        <Pressable onPress={carregarMais} accessibilityRole="button">
          <Text style={estilos.ligacao}>Carregar mais</Text>
        </Pressable>
      )}
      {mais.erro && <Text style={estilos.erro}>{mais.erro}</Text>}
    </View>
  );
}
