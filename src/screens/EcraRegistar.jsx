import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Botao from '../components/Botao';
import CampoTexto from '../components/CampoTexto';
import Opcoes from '../components/Opcoes';
import ModoAvulso from '../components/registar/ModoAvulso';
import ModoIngrediente from '../components/registar/ModoIngrediente';
import ModoReceita from '../components/registar/ModoReceita';
import { cores } from '../theme/cores';
import { REFEICOES, gramas, refeicaoPelaHora } from '../utils/formato';

const MODOS = [
  ['receita', 'Receita', ModoReceita],
  ['ingrediente', 'Ingrediente', ModoIngrediente],
  ['avulso', 'Valor avulso', ModoAvulso],
];

/** Hora escolhida (fuso do telemóvel) em ISO; null se for inválida ou no futuro. */
function lerHora(dia, texto) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(texto);
  if (!m) return null;
  const d = new Date();
  if (dia === 'ontem') d.setDate(d.getDate() - 1);
  d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  return d.getTime() <= Date.now() ? d.toISOString() : null;
}

export default function EcraRegistar({ receitaInicial, onGuardar, onVoltar, onConcluir }) {
  const margens = useSafeAreaInsets();
  const [refeicao, setRefeicao] = useState(refeicaoPelaHora);
  const [quando, setQuando] = useState('agora');
  const [dia, setDia] = useState('hoje');
  const [horaTexto, setHoraTexto] = useState('');
  const [modo, setModo] = useState('receita');
  const [selecoes, setSelecoes] = useState({});
  const [erro, setErro] = useState(null);
  const [aGuardar, setAGuardar] = useState(false);
  const [resultado, setResultado] = useState(null);
  const emCurso = useRef(false);

  // uma função estável por modo, para cada um comunicar a sua seleção
  const mudarReceita = useCallback((v) => setSelecoes((s) => ({ ...s, receita: v })), []);
  const mudarIngrediente = useCallback((v) => setSelecoes((s) => ({ ...s, ingrediente: v })), []);
  const mudarAvulso = useCallback((v) => setSelecoes((s) => ({ ...s, avulso: v })), []);
  const aoMudar = { receita: mudarReceita, ingrediente: mudarIngrediente, avulso: mudarAvulso };

  const selecao = selecoes[modo];
  const dataHora = quando === 'outra' ? lerHora(dia, horaTexto) : undefined;

  // a mensagem de erro deixa de valer quando os dados mudam
  useEffect(() => {
    setErro(null);
  }, [selecao, quando, dia, horaTexto]);

  async function guardar() {
    if (emCurso.current) return; // um toque duplo não pode registar duas vezes
    if (!selecao) return setErro('Completa os dados do que comeste.');
    if (dataHora === null) return setErro('Indica uma hora válida, que não seja no futuro.');
    setErro(null);
    emCurso.current = true;
    setAGuardar(true);
    try {
      setResultado(await onGuardar({ refeicao, data_hora: dataHora, ...selecao.corpo }));
    } catch (e) {
      setErro(e.message);
      emCurso.current = false;
    } finally {
      setAGuardar(false);
    }
  }

  if (resultado) return <Resultado resultado={resultado} onVoltar={onConcluir} />;

  return (
    <KeyboardAvoidingView style={estilos.ecra} behavior="padding">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[estilos.conteudo, { paddingTop: margens.top + 12 }]}
      >
        <Pressable onPress={onVoltar} style={estilos.voltar} accessibilityRole="button">
          <Text style={estilos.ligacao}>‹ Voltar</Text>
        </Pressable>
        <Text style={estilos.titulo} accessibilityRole="header">
          Registar refeição
        </Text>

        <Text style={estilos.seccao}>Refeição</Text>
        <Opcoes opcoes={REFEICOES} valor={refeicao} onMudar={setRefeicao} />

        <Text style={estilos.seccao}>Quando</Text>
        <Opcoes opcoes={[['agora', 'Agora'], ['outra', 'Outra hora']]} valor={quando} onMudar={setQuando} />
        {quando === 'outra' && (
          <>
            <Opcoes opcoes={[['hoje', 'Hoje'], ['ontem', 'Ontem']]} valor={dia} onMudar={setDia} />
            <CampoTexto
              rotulo="Hora (HH:MM)"
              value={horaTexto}
              onChangeText={(t) => {
                const d = t.replace(/\D/g, '').slice(0, 4);
                setHoraTexto(d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d);
              }}
              keyboardType="number-pad"
              placeholder="12:30"
              erro={horaTexto.length === 5 && !dataHora ? 'Hora inválida ou no futuro' : null}
            />
          </>
        )}

        <Text style={estilos.seccao}>O que comeste</Text>
        <Opcoes cheio opcoes={MODOS.map(([k, r]) => [k, r])} valor={modo} onMudar={setModo} />
        {/* Os três ficam montados para não se perder o que já foi escrito */}
        {MODOS.map(([chave, , Modo]) => (
          <View key={chave} style={chave !== modo && estilos.escondido}>
            <Modo onMudar={aoMudar[chave]} inicial={chave === 'receita' ? receitaInicial : undefined} />
          </View>
        ))}
      </ScrollView>

      <View style={[estilos.barra, { paddingBottom: margens.bottom + 12 }]}>
        <View style={estilos.largura}>
          {erro && (
            <Text style={estilos.erro} accessibilityRole="alert">
              {erro}
            </Text>
          )}
          <View style={estilos.total}>
            <Text style={estilos.suave}>Carboidratos</Text>
            <Text style={estilos.valor}>{selecao ? `${gramas(selecao.carbo)} g` : '—'}</Text>
          </View>
          <Botao titulo="Guardar registo" aCarregar={aGuardar} onPress={guardar} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

/** O registo já foi gravado: os avisos informam, não bloqueiam. */
function Resultado({ resultado, onVoltar }) {
  const margens = useSafeAreaInsets();
  const { registo, dia, excede_meta_refeicao, excede_meta_dia } = resultado;
  return (
    <ScrollView
      style={estilos.ecra}
      contentContainerStyle={[
        estilos.conteudo,
        estilos.centro,
        { paddingTop: margens.top + 24, paddingBottom: margens.bottom + 24 },
      ]}
    >
      <Text style={estilos.feito} accessibilityRole="header">
        Refeição registada
      </Text>
      <Text style={estilos.grande}>{gramas(registo.carbo_consumido_g)} g</Text>
      <Text style={[estilos.suave, estilos.meio]}>
        Total do dia: {gramas(dia.total_dia_g)} g
        {dia.percentagem_da_meta !== null ? ` · ${dia.percentagem_da_meta}% da meta` : ''}
      </Text>
      {(excede_meta_refeicao || excede_meta_dia) && (
        <View style={estilos.aviso} accessibilityRole="alert">
          {excede_meta_refeicao && (
            <Text style={estilos.textoAviso}>Este registo passa a tua meta por refeição.</Text>
          )}
          {excede_meta_dia && <Text style={estilos.textoAviso}>O total desse dia passa a tua meta diária.</Text>}
        </View>
      )}
      <View style={estilos.fim}>
        <Botao titulo="Concluir" onPress={onVoltar} />
      </View>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  ecra: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 20, paddingBottom: 24, width: '100%', maxWidth: 520, alignSelf: 'center' },
  voltar: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 15 },
  titulo: { fontSize: 26, fontWeight: '800', color: cores.texto },
  seccao: { marginTop: 12, marginBottom: 8, fontSize: 16, fontWeight: '800', color: cores.texto },
  escondido: { display: 'none' },
  barra: { paddingHorizontal: 20, paddingTop: 10, borderTopWidth: 1, borderTopColor: cores.linha },
  largura: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  erro: { color: cores.erro, fontSize: 14, marginBottom: 6 },
  total: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  suave: { fontSize: 14, color: cores.textoSuave },
  valor: { fontSize: 24, fontWeight: '800', color: cores.texto },
  centro: { flexGrow: 1, justifyContent: 'center' },
  feito: { fontSize: 24, fontWeight: '800', color: cores.sucesso, textAlign: 'center' },
  grande: { marginVertical: 8, fontSize: 56, fontWeight: '800', color: cores.texto, textAlign: 'center' },
  meio: { textAlign: 'center' },
  aviso: { marginTop: 20, backgroundColor: cores.fundoErro, borderRadius: 12, padding: 14, gap: 6 },
  textoAviso: { color: cores.erro, fontSize: 15, fontWeight: '600', textAlign: 'center' },
  fim: { marginTop: 32 },
});
