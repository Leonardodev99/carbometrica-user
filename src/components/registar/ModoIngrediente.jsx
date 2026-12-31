import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { calcularCarbo, obterIngrediente, pesquisarIngredientes } from '../../api/ingredientes';
import { comSessao } from '../../auth/sessao';
import { cores } from '../../theme/cores';
import { gramas, lerNumero } from '../../utils/formato';
import CampoTexto from '../CampoTexto';
import Opcoes from '../Opcoes';
import estilos from './estilosLista';
import usePesquisa from './usePesquisa';

export default function ModoIngrediente({ onMudar }) {
  const [texto, setTexto] = useState('');
  const [ingrediente, setIngrediente] = useState(null);
  const [unidade, setUnidade] = useState('g'); // 'g' ou id da medida caseira
  const [quantidade, setQuantidade] = useState('');
  const [calculo, setCalculo] = useState({ aCalcular: false, carbo: null, erro: null });
  const [erroDetalhe, setErroDetalhe] = useState(null);
  const [tentativa, setTentativa] = useState(0);
  const pesquisar = useCallback((q) => comSessao((t) => pesquisarIngredientes(t, q)), []);
  const { dados, erro, aCarregar, repetir } = usePesquisa(pesquisar, texto);

  const n = lerNumero(quantidade);
  const medida = ingrediente?.medidas.find((m) => m.id === unidade);
  const total = n > 0 ? n * (medida?.gramas_equivalentes ?? 1) : 0;

  async function escolher(item) {
    setErroDetalhe(null);
    try {
      setIngrediente(await comSessao((t) => obterIngrediente(t, item.id)));
      setUnidade('g');
      setQuantidade('');
    } catch (e) {
      setErroDetalhe(e.message);
    }
  }

  // Quem calcula é a API (secção 4.2). Enquanto calcula, não se pode registar.
  useEffect(() => {
    let atual = true;
    onMudar(null);
    if (!ingrediente || !total) {
      setCalculo({ aCalcular: false, carbo: null, erro: null });
      return;
    }
    setCalculo({ aCalcular: true, carbo: null, erro: null });
    const t = setTimeout(() => {
      comSessao((tk) => calcularCarbo(tk, ingrediente.id, total)).then(
        ({ carbo_g }) => {
          if (!atual) return;
          setCalculo({ aCalcular: false, carbo: carbo_g, erro: null });
          onMudar({ corpo: { carbo_consumido_g: carbo_g }, carbo: carbo_g });
        },
        (e) => atual && setCalculo({ aCalcular: false, carbo: null, erro: e.message })
      );
    }, 350);
    return () => {
      atual = false;
      clearTimeout(t);
    };
  }, [ingrediente, total, tentativa, onMudar]);

  if (ingrediente) {
    return (
      <View>
        <View style={[estilos.item, estilos.escolhido]}>
          <View style={estilos.flex}>
            <Text style={estilos.nome}>
              {ingrediente.nome_principal} ({ingrediente.estado})
            </Text>
            <Text style={estilos.suave}>{gramas(ingrediente.carbo_100g)} g de carboidratos por 100 g</Text>
          </View>
          <Pressable onPress={() => setIngrediente(null)} accessibilityRole="button">
            <Text style={estilos.ligacao}>Trocar</Text>
          </Pressable>
        </View>
        <Opcoes
          opcoes={[['g', 'Gramas'], ...ingrediente.medidas.map((m) => [m.id, m.descricao])]}
          valor={unidade}
          onMudar={(u) => {
            setUnidade(u);
            setQuantidade(u === 'g' ? '' : '1');
          }}
        />
        <CampoTexto
          rotulo={medida ? `Quantidade (${medida.descricao})` : 'Quantidade em gramas'}
          value={quantidade}
          onChangeText={setQuantidade}
          keyboardType="decimal-pad"
          erro={quantidade && !(n > 0) ? 'Indica um número maior que 0' : null}
        />
        {medida && total > 0 && <Text style={estilos.suave}>Equivale a {gramas(total)} g</Text>}
        {calculo.aCalcular && <ActivityIndicator color={cores.azul} />}
        {calculo.erro && (
          <Pressable onPress={() => setTentativa((v) => v + 1)} accessibilityRole="button">
            <Text style={estilos.erro}>{calculo.erro} Toca para tentar novamente.</Text>
          </Pressable>
        )}
        <Text style={estilos.suave}>No histórico aparece como "Alimento avulso".</Text>
      </View>
    );
  }

  return (
    <View>
      <CampoTexto rotulo="Procurar ingrediente" value={texto} onChangeText={setTexto} placeholder="Ex.: arroz" />
      {erro && (
        <Pressable onPress={repetir} accessibilityRole="button">
          <Text style={estilos.erro}>{erro} Toca para tentar novamente.</Text>
        </Pressable>
      )}
      {erroDetalhe && <Text style={estilos.erro}>{erroDetalhe}</Text>}
      {aCarregar && <ActivityIndicator color={cores.azul} />}
      {!aCarregar && dados?.length === 0 && <Text style={estilos.suave}>Nenhum ingrediente encontrado.</Text>}
      {!aCarregar &&
        dados?.map((i) => (
          <Pressable key={i.id} onPress={() => escolher(i)} style={estilos.item} accessibilityRole="button">
            <View style={estilos.flex}>
              <Text style={estilos.nome}>
                {i.nome_principal} ({i.estado})
              </Text>
              <Text style={estilos.suave}>{gramas(i.carbo_100g)} g por 100 g</Text>
            </View>
          </Pressable>
        ))}
    </View>
  );
}
