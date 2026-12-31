import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { calcularCarbo } from '../api/ingredientes';
import { comSessao } from '../auth/sessao';
import CampoTexto from '../components/CampoTexto';
import Confirmacao from '../components/Confirmacao';
import Opcoes from '../components/Opcoes';
import Pagina from '../components/Pagina';
import { cores } from '../theme/cores';
import { gramas, lerNumero } from '../utils/formato';
import { CONFIANCA, NOME_ESTADO } from '../utils/ingredientes';

export default function EcraIngrediente({ ingrediente: i, onEditar, onApagar, onVoltar }) {
  const [confirmar, setConfirmar] = useState(false);
  const [aApagar, setAApagar] = useState(false);
  const [erro, setErro] = useState(null);

  async function apagar() {
    setAApagar(true);
    try {
      await onApagar();
    } catch (e) {
      setErro(e.message);
      setAApagar(false);
    }
  }

  const factos = [
    ['Carboidratos', `${gramas(i.carbo_100g)} g`],
    ['Fibra', i.fibra_100g === null ? '—' : `${gramas(i.fibra_100g)} g`],
    ['Índice glicémico', i.indice_glicemico === null ? '—' : gramas(i.indice_glicemico)],
  ];

  return (
    <Pagina titulo={i.nome_principal} onVoltar={onVoltar}>
      <Text style={estilos.suave}>
        {[NOME_ESTADO[i.estado], i.categoria?.nome, i.origem_angola && 'De Angola'].filter(Boolean).join(' · ')}
      </Text>

      {i.status === 'pendente' && (
        <Text style={estilos.pendente}>Pendente: ainda não foi aprovado.</Text>
      )}
      {i.status === 'rejeitado' && (
        <View style={estilos.rejeitado}>
          <Text style={estilos.tituloRejeitado}>Rejeitado</Text>
          <Text style={estilos.texto}>{i.motivo_rejeicao}</Text>
        </View>
      )}

      <Text style={estilos.seccao}>Por 100 g</Text>
      <View style={estilos.cartoes}>
        {factos.map(([rotulo, valor]) => (
          <View key={rotulo} style={estilos.cartao}>
            <Text style={estilos.valor}>{valor}</Text>
            <Text style={estilos.suave}>{rotulo}</Text>
          </View>
        ))}
      </View>

      <Calculadora ingrediente={i} />

      {i.sinonimos.length > 0 && (
        <>
          <Text style={estilos.seccao}>Outros nomes</Text>
          {i.sinonimos.map((s) => (
            <Text key={s.id} style={estilos.texto}>
              {s.nome} ({s.idioma})
            </Text>
          ))}
        </>
      )}

      <Text style={estilos.seccao}>Fonte</Text>
      <Text style={estilos.texto}>
        {i.fonte
          ? `${i.fonte.nome}${i.fonte.ano ? `, ${i.fonte.ano}` : ''} · confiança ${CONFIANCA[i.fonte.nivel_confianca]}`
          : 'Sem fonte indicada'}
      </Text>

      {i.status === 'pendente' && (
        <>
          {erro && (
            <Text style={estilos.erro} accessibilityRole="alert">
              {erro}
            </Text>
          )}
          <Pressable onPress={onEditar} style={estilos.acao} accessibilityRole="button">
            <Text style={estilos.ligacao}>Editar</Text>
          </Pressable>
          {confirmar ? (
            <Confirmacao
              perigo
              pergunta="Apagar este ingrediente que propuseste?"
              confirmar="Sim, apagar"
              aOcupar={aApagar}
              onConfirmar={apagar}
              onCancelar={() => setConfirmar(false)}
            />
          ) : (
            <Pressable onPress={() => setConfirmar(true)} style={estilos.acao} accessibilityRole="button">
              <Text style={[estilos.ligacao, { color: cores.erro }]}>Apagar</Text>
            </Pressable>
          )}
        </>
      )}
    </Pagina>
  );
}

function Calculadora({ ingrediente }) {
  const [quantidade, setQuantidade] = useState('100');
  const [unidade, setUnidade] = useState('g');
  const [resultado, setResultado] = useState({ aCalcular: false, dados: null, erro: null });
  const [tentativa, setTentativa] = useState(0);
  const n = lerNumero(quantidade);
  const medida = ingrediente.medidas.find((m) => m.id === unidade);
  const total = n > 0 ? n * (medida?.gramas_equivalentes ?? 1) : 0;

  useEffect(() => {
    let atual = true;
    if (!total) {
      setResultado({ aCalcular: false, dados: null, erro: null });
      return;
    }
    setResultado({ aCalcular: true, dados: null, erro: null });
    const t = setTimeout(() => {
      comSessao((tk) => calcularCarbo(tk, ingrediente.id, total)).then(
        (dados) => atual && setResultado({ aCalcular: false, dados, erro: null }),
        (e) => atual && setResultado({ aCalcular: false, dados: null, erro: e.message })
      );
    }, 350);
    return () => {
      atual = false;
      clearTimeout(t);
    };
  }, [ingrediente.id, total, tentativa]);

  return (
    <>
      <Text style={estilos.seccao}>Calculadora</Text>
      <Opcoes
        opcoes={[['g', 'Gramas'], ...ingrediente.medidas.map((m) => [m.id, m.descricao])]}
        valor={unidade}
        onMudar={(u) => {
          setUnidade(u);
          setQuantidade(u === 'g' ? '100' : '1');
        }}
      />
      <CampoTexto rotulo="Quantidade" value={quantidade} onChangeText={setQuantidade} keyboardType="decimal-pad" />
      <View style={estilos.resultado} accessibilityLiveRegion="polite">
        {resultado.aCalcular && <ActivityIndicator color={cores.azul} />}
        {resultado.erro && (
          <Pressable onPress={() => setTentativa((v) => v + 1)} accessibilityRole="button">
            <Text style={estilos.erro}>{resultado.erro} Toca para tentar novamente.</Text>
          </Pressable>
        )}
        {resultado.dados && (
          <>
            <Text style={estilos.grande}>{gramas(resultado.dados.carbo_g)} g</Text>
            <Text style={estilos.suave}>
              de carboidratos em {gramas(resultado.dados.gramas)} g
              {ingrediente.fibra_100g !== null ? ` · ${gramas(resultado.dados.carbo_liquido_g)} g líquidos` : ''}
            </Text>
          </>
        )}
        {!total && <Text style={estilos.suave}>Indica uma quantidade maior que 0.</Text>}
      </View>
    </>
  );
}

const estilos = StyleSheet.create({
  suave: { fontSize: 13, color: cores.textoSuave, marginTop: 2 },
  texto: { fontSize: 15, color: cores.texto, marginTop: 4 },
  pendente: { marginTop: 12, padding: 12, borderRadius: 12, borderWidth: 1.5, borderColor: cores.laranja, color: cores.texto },
  rejeitado: { marginTop: 12, padding: 14, borderRadius: 12, backgroundColor: cores.fundoErro },
  tituloRejeitado: { color: cores.erro, fontWeight: '800' },
  seccao: { marginTop: 22, marginBottom: 8, fontSize: 17, fontWeight: '800', color: cores.texto },
  cartoes: { flexDirection: 'row', gap: 8 },
  cartao: { flex: 1, backgroundColor: '#F7F9FC', borderRadius: 14, padding: 12 },
  valor: { fontSize: 20, fontWeight: '800', color: cores.texto },
  resultado: { backgroundColor: '#F7F9FC', borderRadius: 14, padding: 16, alignItems: 'center' },
  grande: { fontSize: 36, fontWeight: '800', color: cores.texto },
  erro: { color: cores.erro, fontSize: 14, marginTop: 8 },
  acao: { minHeight: 44, marginTop: 8, justifyContent: 'center', alignItems: 'center' },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 15 },
});
