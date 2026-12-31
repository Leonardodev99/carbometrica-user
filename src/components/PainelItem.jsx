import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { obterIngrediente, pesquisarIngredientes } from '../api/ingredientes';
import { comSessao } from '../auth/sessao';
import { cores } from '../theme/cores';
import { gramas, lerNumero } from '../utils/formato';
import Botao from './Botao';
import CampoTexto from './CampoTexto';
import Opcoes from './Opcoes';
import estilosLista from './registar/estilosLista';
import usePesquisa from './registar/usePesquisa';

/**
 * Adicionar (item = null) ou alterar um ingrediente da receita.
 * @param {{ item: object|null, onGuardar: (dados: object) => Promise<void>,
 *           onRemover?: () => Promise<void>, onFechar: () => void }} props
 */
export default function PainelItem({ item, onGuardar, onRemover, onFechar }) {
  const [texto, setTexto] = useState('');
  const [ingrediente, setIngrediente] = useState(null);
  const [unidade, setUnidade] = useState(item?.medida_caseira_id ?? 'g');
  const [quantidade, setQuantidade] = useState(item ? gramas(item.quantidade) : '');
  const [erro, setErro] = useState(null);
  const [aOcupar, setAOcupar] = useState(false);
  const pesquisar = useCallback((q) => comSessao((t) => pesquisarIngredientes(t, q)), []);
  const { dados, erro: erroPesquisa, aCarregar, repetir } = usePesquisa(pesquisar, texto);

  const buscar = useCallback(async (id) => {
    setErro(null);
    try {
      setIngrediente(await comSessao((t) => obterIngrediente(t, id)));
    } catch (e) {
      setErro(e.message);
    }
  }, []);

  // ao alterar, é preciso o detalhe para ter as medidas caseiras
  const [pedido] = useState(() => item && buscar(item.ingrediente_id));

  async function executar(acao) {
    if (aOcupar) return;
    setAOcupar(true);
    setErro(null);
    try {
      await acao();
      onFechar();
    } catch (e) {
      setErro(e.message);
      setAOcupar(false);
    }
  }

  function guardar() {
    const n = lerNumero(quantidade);
    if (!(n > 0)) return setErro('Indica uma quantidade maior que 0.');
    executar(() =>
      onGuardar({
        ingrediente_id: ingrediente.id,
        quantidade: n,
        medida_caseira_id: unidade === 'g' ? null : unidade,
      })
    );
  }

  return (
    <View style={estilos.painel}>
      {ingrediente ? (
        <>
          <Text style={estilos.titulo}>
            {ingrediente.nome_principal} ({ingrediente.estado})
          </Text>
          <Opcoes
            opcoes={[['g', 'Gramas'], ...ingrediente.medidas.map((m) => [m.id, m.descricao])]}
            valor={unidade}
            onMudar={(u) => {
              setUnidade(u);
              setQuantidade(u === 'g' ? '' : '1');
            }}
          />
          <CampoTexto rotulo="Quantidade" value={quantidade} onChangeText={setQuantidade} keyboardType="decimal-pad" />
          <Botao titulo={item ? 'Guardar ingrediente' : 'Adicionar'} aCarregar={aOcupar} onPress={guardar} />
        </>
      ) : item && pedido ? (
        !erro && <ActivityIndicator color={cores.azul} />
      ) : (
        <>
          <CampoTexto rotulo="Procurar ingrediente" value={texto} onChangeText={setTexto} autoFocus />
          {erroPesquisa && (
            <Pressable onPress={repetir} accessibilityRole="button">
              <Text style={estilosLista.erro}>{erroPesquisa} Toca para tentar novamente.</Text>
            </Pressable>
          )}
          {aCarregar && <ActivityIndicator color={cores.azul} />}
          {!aCarregar && dados?.length === 0 && <Text style={estilosLista.suave}>Nenhum ingrediente encontrado.</Text>}
          {!aCarregar &&
            dados?.map((i) => (
              <Pressable key={i.id} onPress={() => buscar(i.id)} style={estilosLista.item} accessibilityRole="button">
                <Text style={estilosLista.nome}>
                  {i.nome_principal} ({i.estado})
                </Text>
              </Pressable>
            ))}
        </>
      )}
      {erro && <Text style={estilosLista.erro}>{erro}</Text>}
      <View style={estilos.linha}>
        <Pressable onPress={onFechar} style={estilos.alvo} accessibilityRole="button">
          <Text style={estilos.ligacao}>Fechar</Text>
        </Pressable>
        {onRemover && (
          <Pressable onPress={() => executar(onRemover)} style={estilos.alvo} accessibilityRole="button">
            <Text style={[estilos.ligacao, { color: cores.erro }]}>Remover da receita</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  painel: { borderWidth: 1.5, borderColor: cores.azul, borderRadius: 14, padding: 14, marginTop: 8 },
  titulo: { fontSize: 16, fontWeight: '800', color: cores.texto, marginBottom: 10 },
  linha: { flexDirection: 'row', justifyContent: 'space-between' },
  alvo: { minHeight: 44, justifyContent: 'center' },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 14 },
});
