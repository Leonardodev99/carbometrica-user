import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AnelProgresso from '../components/AnelProgresso';
import Botao from '../components/Botao';
import { cores } from '../theme/cores';
import { REFEICOES, dataPorExtenso, gramas, hora } from '../utils/formato';

/**
 * @param {{ nome: string, resumo: object|null, perfil: object|null, erro: string|null,
 *           aAtualizar: boolean, onAtualizar: () => void, onRegistar: () => void,
 *           onDefinirMetas: () => void, onSair: () => void }} props
 */
export default function EcraHoje(props) {
  const { nome, resumo, perfil, erro, aAtualizar, onAtualizar, onRegistar, onDefinirMetas, onHistorico, onEvolucao, onSair } = props;
  const margens = useSafeAreaInsets();

  return (
    <View style={estilos.ecra}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={aAtualizar} onRefresh={onAtualizar} />}
        contentContainerStyle={[estilos.conteudo, { paddingTop: margens.top + 16 }]}
      >
        <View style={estilos.cabecalho}>
          <View style={estilos.flex}>
            <Text style={estilos.ola} accessibilityRole="header">
              Olá, {nome.split(' ')[0]}
            </Text>
            {resumo && <Text style={estilos.suave}>{dataPorExtenso(resumo.data)}</Text>}
          </View>
        </View>

        <View style={estilos.atalhos}>
          {[
            ['Histórico', onHistorico],
            ['Evolução', onEvolucao],
            ['Perfil', onDefinirMetas],
            ['Sair', onSair],
          ].map(([titulo, acao]) => (
            <Pressable key={titulo} onPress={acao} style={estilos.alvo} accessibilityRole="button">
              <Text style={estilos.ligacao}>{titulo}</Text>
            </Pressable>
          ))}
        </View>

        {erro && (
          <View style={estilos.erro} accessibilityRole="alert">
            <Text style={estilos.textoErro}>{erro}</Text>
            <Pressable onPress={onAtualizar} style={estilos.alvo} accessibilityRole="button">
              <Text style={estilos.ligacao}>Tentar novamente</Text>
            </Pressable>
          </View>
        )}

        {!resumo && !erro && <ActivityIndicator size="large" color={cores.azul} style={estilos.espera} />}

        {resumo && <Conteudo resumo={resumo} perfil={perfil} onDefinirMetas={onDefinirMetas} />}
      </ScrollView>

      <View style={[estilos.barraBotao, { paddingBottom: margens.bottom + 12 }]}>
        <View style={estilos.largura}>
          <Botao titulo="Registar refeição" onPress={onRegistar} />
        </View>
      </View>
    </View>
  );
}

function Conteudo({ resumo, perfil, onDefinirMetas }) {
  const meta = resumo.meta_carbo_dia_g;
  const metaRefeicao = perfil?.meta_carbo_refeicao_g ?? null;
  const acima = meta !== null && resumo.total_dia_g > meta;

  return (
    <>
      <View style={estilos.cartaoTotal}>
        <AnelProgresso percentagem={resumo.percentagem_da_meta ?? 0} cor={acima ? cores.erro : cores.laranja}>
          <Text style={estilos.total}>{gramas(resumo.total_dia_g)} g</Text>
          <Text style={estilos.suave}>{meta === null ? 'de carboidratos' : `de ${gramas(meta)} g`}</Text>
        </AnelProgresso>

        {meta !== null && (
          <>
            <Text style={[estilos.restante, acima && { color: cores.erro }]}>
              {acima
                ? `Acima da meta em ${gramas(resumo.total_dia_g - meta)} g`
                : `Faltam ${gramas(resumo.meta_restante_g)} g para a meta`}
            </Text>
            <Text style={estilos.suave}>
              {resumo.percentagem_da_meta}% da meta diária
              {perfil ? ` · definida ${perfil.definido_por === 'medico' ? 'pelo teu médico' : 'por ti'}` : ''}
            </Text>
          </>
        )}
      </View>

      {meta === null && (
        <View style={estilos.semMetas}>
          <Text style={estilos.tituloSemMetas}>Define as tuas metas</Text>
          <Text style={estilos.suave}>Assim vês quanto falta para o teu limite diário.</Text>
          <Pressable onPress={onDefinirMetas} style={estilos.alvo} accessibilityRole="button">
            <Text style={estilos.ligacao}>Definir metas</Text>
          </Pressable>
        </View>
      )}

      <Text style={estilos.seccao} accessibilityRole="header">
        Por refeição
      </Text>
      {metaRefeicao !== null && <Text style={estilos.suave}>Meta por refeição: {gramas(metaRefeicao)} g</Text>}

      {REFEICOES.map(([chave, rotulo]) => {
        const total = resumo.por_refeicao_g[chave];
        const excede = metaRefeicao !== null && total > metaRefeicao;
        return (
          <View key={chave} style={[estilos.refeicao, excede && estilos.refeicaoAcima]}>
            <View style={estilos.linha}>
              <Text style={estilos.nomeRefeicao}>{rotulo}</Text>
              <Text style={[estilos.gramas, total === undefined && estilos.vazio, excede && { color: cores.erro }]}>
                {total === undefined ? 'Sem registos' : `${gramas(total)} g`}
              </Text>
            </View>
            {excede && <Text style={estilos.textoErro}>Acima da meta por refeição</Text>}
            {resumo.registos
              .filter((r) => r.refeicao === chave)
              .map((r) => (
                <View key={r.id} style={estilos.linha}>
                  <Text style={[estilos.suave, estilos.flex]} numberOfLines={1}>
                    {hora(r.data_hora)} · {r.receita?.nome ?? 'Alimento avulso'}
                  </Text>
                  <Text style={estilos.suave}>{gramas(r.carbo_consumido_g)} g</Text>
                </View>
              ))}
          </View>
        );
      })}
    </>
  );
}

const estilos = StyleSheet.create({
  ecra: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 20, paddingBottom: 24, width: '100%', maxWidth: 520, alignSelf: 'center' },
  flex: { flex: 1 },
  cabecalho: { flexDirection: 'row', alignItems: 'center' },
  atalhos: { flexDirection: 'row', gap: 24, marginBottom: 8 },
  ola: { fontSize: 26, fontWeight: '800', color: cores.texto },
  suave: { fontSize: 14, color: cores.textoSuave, marginTop: 2 },
  alvo: { minHeight: 44, justifyContent: 'center' },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 14 },
  espera: { marginTop: 80 },
  erro: { backgroundColor: cores.fundoErro, borderRadius: 12, padding: 14, marginBottom: 16 },
  textoErro: { color: cores.erro, fontSize: 13, marginTop: 2 },
  cartaoTotal: { alignItems: 'center', backgroundColor: '#F7F9FC', borderRadius: 20, padding: 20 },
  total: { fontSize: 40, fontWeight: '800', color: cores.texto },
  restante: { marginTop: 16, fontSize: 17, fontWeight: '700', color: cores.texto },
  semMetas: { marginTop: 12, borderWidth: 1.5, borderColor: cores.laranja, borderRadius: 14, padding: 16 },
  tituloSemMetas: { fontSize: 16, fontWeight: '700', color: cores.texto },
  seccao: { marginTop: 24, fontSize: 18, fontWeight: '800', color: cores.texto },
  refeicao: { marginTop: 10, borderWidth: 1.5, borderColor: cores.linha, borderRadius: 14, padding: 14 },
  refeicaoAcima: { borderColor: '#F2B8B8' },
  linha: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  nomeRefeicao: { fontSize: 16, fontWeight: '700', color: cores.texto },
  gramas: { fontSize: 16, fontWeight: '700', color: cores.texto },
  vazio: { fontSize: 13, fontWeight: '400', color: cores.textoSuave },
  barraBotao: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: cores.linha },
  largura: { width: '100%', maxWidth: 480, alignSelf: 'center' },
});
