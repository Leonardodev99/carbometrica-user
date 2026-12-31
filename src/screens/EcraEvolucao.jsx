import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GraficoBarras from '../components/GraficoBarras';
import Opcoes from '../components/Opcoes';
import { cores } from '../theme/cores';
import { REFEICOES, dataPorExtenso, gramas } from '../utils/formato';

const PERIODOS = [[7, '7 dias'], [14, '14 dias'], [30, '30 dias']];
const NOMES = Object.fromEntries(REFEICOES);

export default function EcraEvolucao({ periodo, onPeriodo, resumo, erro, onTentar, onVoltar }) {
  const margens = useSafeAreaInsets();

  return (
    <ScrollView
      style={estilos.ecra}
      contentContainerStyle={[
        estilos.conteudo,
        { paddingTop: margens.top + 12, paddingBottom: margens.bottom + 24 },
      ]}
    >
      <Pressable onPress={onVoltar} style={estilos.alvo} accessibilityRole="button">
        <Text style={estilos.ligacao}>‹ Voltar</Text>
      </Pressable>
      <Text style={estilos.titulo} accessibilityRole="header">
        Evolução
      </Text>
      <Opcoes cheio opcoes={PERIODOS} valor={periodo} onMudar={onPeriodo} />

      {erro && (
        <Pressable onPress={onTentar} style={estilos.erro} accessibilityRole="button">
          <Text style={estilos.textoErro}>{erro}</Text>
          <Text style={estilos.ligacao}>Tentar novamente</Text>
        </Pressable>
      )}
      {!resumo && !erro && <ActivityIndicator size="large" color={cores.azul} style={estilos.espera} />}
      {resumo && <Conteudo key={resumo.total_dias} resumo={resumo} />}
    </ScrollView>
  );
}

function Conteudo({ resumo }) {
  const { dias, totais, meta_carbo_dia_g: meta } = resumo;
  const [escolhido, setEscolhido] = useState(resumo.ate);
  const [tabela, setTabela] = useState(false);
  const dia = dias.find((d) => d.data === escolhido) ?? dias.at(-1);

  if (totais.dias_com_registo === 0) {
    return <Text style={estilos.vazio}>Não há registos nos últimos {resumo.total_dias} dias.</Text>;
  }

  return (
    <>
      <View style={estilos.cartoes}>
        <Cartao valor={`${gramas(totais.media_dias_com_registo_g)} g`} rotulo="Média por dia" />
        <Cartao
          valor={meta === null ? '—' : String(totais.dias_acima_da_meta)}
          rotulo="Dias acima da meta"
        />
        <Cartao valor={`${gramas(totais.maximo.total_g)} g`} rotulo="Dia máximo" />
      </View>
      <Text style={estilos.suave}>
        Média dos {totais.dias_com_registo} dias com registos, em {resumo.total_dias}. Hoje ainda pode mudar.
      </Text>

      <Text style={estilos.seccao}>Carboidratos por dia (g)</Text>
      {meta === null ? (
        <Text style={estilos.suave}>Define uma meta diária no Perfil para a veres no gráfico.</Text>
      ) : (
        <View style={estilos.legenda}>
          <Legenda cor={cores.azul} texto="Dentro da meta" />
          <Legenda cor={cores.erro} texto="Acima da meta" />
          <View style={estilos.itemLegenda}>
            <Text style={estilos.tracejado}>- - -</Text>
            <Text style={estilos.suave}>Meta {gramas(meta)} g</Text>
          </View>
        </View>
      )}
      <GraficoBarras dias={dias} meta={meta} escolhido={dia.data} onEscolher={setEscolhido} />

      <View style={estilos.detalhe} accessibilityLiveRegion="polite">
        <Text style={estilos.nomeDia}>{dataPorExtenso(dia.data)}</Text>
        {dia.num_registos === 0 ? (
          <Text style={estilos.suave}>Sem registos</Text>
        ) : (
          <>
            <Text style={estilos.totalDia}>
              {gramas(dia.total_g)} g{dia.percentagem_da_meta !== null ? ` · ${dia.percentagem_da_meta}% da meta` : ''}
            </Text>
            {REFEICOES.filter(([k]) => dia.por_refeicao_g[k] !== undefined).map(([k]) => (
              <View key={k} style={estilos.linha}>
                <Text style={estilos.suave}>
                  {NOMES[k]}
                  {dia.refeicoes_acima_da_meta?.includes(k) ? ' (acima da meta por refeição)' : ''}
                </Text>
                <Text style={estilos.suave}>{gramas(dia.por_refeicao_g[k])} g</Text>
              </View>
            ))}
          </>
        )}
      </View>
      <Text style={estilos.suave}>Toca numa barra para veres esse dia.</Text>

      <Pressable onPress={() => setTabela((v) => !v)} style={estilos.alvo} accessibilityRole="button">
        <Text style={estilos.ligacao}>{tabela ? 'Esconder valores' : 'Ver valores em lista'}</Text>
      </Pressable>
      {tabela &&
        [...dias].reverse().map((d) => (
          <View key={d.data} style={[estilos.linha, estilos.linhaTabela]}>
            <Text style={estilos.suave}>{dataPorExtenso(d.data)}</Text>
            <Text style={estilos.suave}>
              {d.num_registos ? `${gramas(d.total_g)} g${d.acima_da_meta ? ' ▲ acima' : ''}` : 'Sem registos'}
            </Text>
          </View>
        ))}
    </>
  );
}

const Cartao = ({ valor, rotulo }) => (
  <View style={estilos.cartao}>
    <Text style={estilos.valor}>{valor}</Text>
    <Text style={estilos.rotulo}>{rotulo}</Text>
  </View>
);

const Legenda = ({ cor, texto }) => (
  <View style={estilos.itemLegenda}>
    <View style={[estilos.amostra, { backgroundColor: cor }]} />
    <Text style={estilos.suave}>{texto}</Text>
  </View>
);

const estilos = StyleSheet.create({
  ecra: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 20, width: '100%', maxWidth: 520, alignSelf: 'center' },
  alvo: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 15 },
  titulo: { fontSize: 26, fontWeight: '800', color: cores.texto, marginBottom: 12 },
  espera: { marginTop: 80 },
  erro: { backgroundColor: cores.fundoErro, borderRadius: 12, padding: 14, gap: 8 },
  textoErro: { color: cores.erro, fontSize: 14 },
  vazio: { marginTop: 40, textAlign: 'center', color: cores.textoSuave },
  cartoes: { flexDirection: 'row', gap: 8, marginTop: 4, marginBottom: 6 },
  cartao: { flex: 1, backgroundColor: '#F7F9FC', borderRadius: 14, padding: 12 },
  valor: { fontSize: 22, fontWeight: '800', color: cores.texto },
  rotulo: { fontSize: 12, color: cores.textoSuave, marginTop: 2 },
  suave: { fontSize: 13, color: cores.textoSuave },
  seccao: { marginTop: 20, marginBottom: 6, fontSize: 16, fontWeight: '800', color: cores.texto },
  legenda: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginBottom: 8 },
  itemLegenda: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  amostra: { width: 10, height: 10, borderRadius: 3 },
  tracejado: { fontSize: 13, fontWeight: '800', color: cores.texto },
  detalhe: { marginTop: 10, marginBottom: 6, borderWidth: 1.5, borderColor: cores.linha, borderRadius: 14, padding: 14, gap: 4 },
  nomeDia: { fontSize: 14, fontWeight: '800', color: cores.texto },
  totalDia: { fontSize: 18, fontWeight: '800', color: cores.texto },
  linha: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  linhaTabela: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: cores.linha },
});
