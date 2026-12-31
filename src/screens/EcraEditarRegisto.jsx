import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Botao from '../components/Botao';
import CampoTexto from '../components/CampoTexto';
import Opcoes from '../components/Opcoes';
import { cores } from '../theme/cores';
import {
  REFEICOES, dataCurta, gramas, hora, lerDataHora, lerNumero, mascaraData, mascaraHora,
} from '../utils/formato';

export default function EcraEditarRegisto({ registo, onGuardar, onApagar, onVoltar }) {
  const margens = useSafeAreaInsets();
  const original = {
    refeicao: registo.refeicao,
    data: dataCurta(registo.data_hora),
    hora: hora(registo.data_hora),
    carbo: gramas(registo.carbo_consumido_g),
  };
  const [refeicao, setRefeicao] = useState(original.refeicao);
  const [data, setData] = useState(original.data);
  const [horaTexto, setHora] = useState(original.hora);
  const [carbo, setCarbo] = useState(original.carbo);
  const [erro, setErro] = useState(null);
  const [aOcupar, setAOcupar] = useState(null); // 'guardar' | 'apagar'
  const [confirmar, setConfirmar] = useState(false);
  const emCurso = useRef(false);

  async function executar(tipo, acao) {
    if (emCurso.current) return;
    emCurso.current = true;
    setAOcupar(tipo);
    setErro(null);
    try {
      await acao();
    } catch (e) {
      setErro(e.message);
      emCurso.current = false;
      setAOcupar(null);
    }
  }

  function guardar() {
    // só se envia o que mudou
    const corpo = {};
    if (refeicao !== original.refeicao) corpo.refeicao = refeicao;
    if (data !== original.data || horaTexto !== original.hora) {
      corpo.data_hora = lerDataHora(data, horaTexto);
      if (!corpo.data_hora) return setErro('Indica uma data e hora válidas, que não sejam no futuro.');
    }
    if (!registo.receita_id && carbo !== original.carbo) {
      const n = lerNumero(carbo);
      if (!(n > 0)) return setErro('Os carboidratos têm de ser um número maior que 0.');
      corpo.carbo_consumido_g = n;
    }
    if (!Object.keys(corpo).length) return onVoltar();
    executar('guardar', () => onGuardar(corpo));
  }

  return (
    <KeyboardAvoidingView style={estilos.ecra} behavior="padding">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          estilos.conteudo,
          { paddingTop: margens.top + 12, paddingBottom: margens.bottom + 24 },
        ]}
      >
        <Pressable onPress={onVoltar} style={estilos.alvo} accessibilityRole="button">
          <Text style={estilos.ligacao}>‹ Voltar</Text>
        </Pressable>
        <Text style={estilos.titulo} accessibilityRole="header">
          Editar registo
        </Text>
        <Text style={estilos.suave}>{registo.receita?.nome ?? 'Alimento avulso'}</Text>

        <Text style={estilos.seccao}>Refeição</Text>
        <Opcoes opcoes={REFEICOES} valor={refeicao} onMudar={setRefeicao} />

        <View style={estilos.linha}>
          <View style={estilos.flex}>
            <CampoTexto
              rotulo="Data"
              value={data}
              onChangeText={(t) => setData(mascaraData(t))}
              keyboardType="number-pad"
              placeholder="DD/MM/AAAA"
            />
          </View>
          <View style={estilos.flex}>
            <CampoTexto
              rotulo="Hora"
              value={horaTexto}
              onChangeText={(t) => setHora(mascaraHora(t))}
              keyboardType="number-pad"
              placeholder="HH:MM"
            />
          </View>
        </View>

        {registo.receita_id ? (
          <View style={estilos.nota}>
            <Text style={estilos.valor}>{gramas(registo.carbo_consumido_g)} g</Text>
            <Text style={estilos.suave}>
              Os carboidratos vêm da receita. Para mudar as porções, apaga este registo e regista de novo.
            </Text>
          </View>
        ) : (
          <CampoTexto rotulo="Carboidratos (g)" value={carbo} onChangeText={setCarbo} keyboardType="decimal-pad" />
        )}

        {erro && (
          <Text style={estilos.erro} accessibilityRole="alert">
            {erro}
          </Text>
        )}
        <Botao titulo="Guardar alterações" aCarregar={aOcupar === 'guardar'} onPress={guardar} />

        {confirmar ? (
          <View style={estilos.confirmar}>
            <Text style={estilos.pergunta}>Apagar este registo? Não dá para recuperar.</Text>
            <Pressable
              onPress={() => executar('apagar', onApagar)}
              disabled={!!aOcupar}
              style={estilos.apagar}
              accessibilityRole="button"
            >
              <Text style={estilos.textoApagar}>{aOcupar === 'apagar' ? 'A apagar…' : 'Sim, apagar'}</Text>
            </Pressable>
            <Pressable onPress={() => setConfirmar(false)} style={estilos.centro} accessibilityRole="button">
              <Text style={estilos.ligacao}>Cancelar</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={() => setConfirmar(true)} style={estilos.centro} accessibilityRole="button">
            <Text style={estilos.ligacaoApagar}>Apagar registo</Text>
          </Pressable>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  ecra: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 20, width: '100%', maxWidth: 520, alignSelf: 'center' },
  flex: { flex: 1 },
  linha: { flexDirection: 'row', gap: 12 },
  alvo: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  centro: { minHeight: 48, marginTop: 8, justifyContent: 'center', alignItems: 'center' },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 15 },
  ligacaoApagar: { color: cores.erro, fontWeight: '700', fontSize: 15 },
  titulo: { fontSize: 26, fontWeight: '800', color: cores.texto },
  suave: { fontSize: 14, color: cores.textoSuave, marginTop: 4 },
  seccao: { marginTop: 20, marginBottom: 8, fontSize: 16, fontWeight: '800', color: cores.texto },
  nota: { backgroundColor: '#F7F9FC', borderRadius: 12, padding: 14, marginBottom: 16 },
  valor: { fontSize: 24, fontWeight: '800', color: cores.texto },
  erro: { color: cores.erro, fontSize: 14, marginBottom: 10 },
  confirmar: { marginTop: 16, backgroundColor: cores.fundoErro, borderRadius: 12, padding: 14 },
  pergunta: { color: cores.texto, fontSize: 15, marginBottom: 12, textAlign: 'center' },
  apagar: { minHeight: 48, borderRadius: 12, backgroundColor: cores.erro, alignItems: 'center', justifyContent: 'center' },
  textoApagar: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});
