import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CampoTexto from '../components/CampoTexto';
import Opcoes from '../components/Opcoes';
import { cores } from '../theme/cores';
import { REFEICOES, dataPorExtenso, diaDeAngola, gramas, hora, lerData, mascaraData } from '../utils/formato';

const PERIODOS = [['tudo', 'Tudo'], ['7', '7 dias'], ['30', '30 dias'], ['datas', 'Escolher datas']];
const NOMES = Object.fromEntries(REFEICOES);

/** Agrupa (já vêm ordenados) pelo dia de Angola */
function porDia(registos, haMais) {
  const dias = [];
  for (const r of registos) {
    const dia = diaDeAngola(r.data_hora);
    if (dias.at(-1)?.dia !== dia) dias.push({ dia, data: [] }); // "data" é o nome que o SectionList pede
    dias.at(-1).data.push(r);
  }
  return dias.map((d, i) => ({
    ...d,
    // o último dia carregado pode estar incompleto: não mostrar um total errado
    total: haMais && i === dias.length - 1 ? null : d.data.reduce((s, r) => s + r.carbo_consumido_g, 0),
  }));
}

export default function EcraHistorico({
  filtros, onFiltrar, registos, haMais, aCarregar, erro, onMais, onAtualizar, onAbrir, onVoltar,
}) {
  const margens = useSafeAreaInsets();
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const seccoes = porDia(registos ?? [], haMais);

  function mudarData(campo, texto) {
    const novoDe = campo === 'de' ? mascaraData(texto) : de;
    const novoAte = campo === 'ate' ? mascaraData(texto) : ate;
    setDe(novoDe);
    setAte(novoAte);
    onFiltrar({ ...filtros, de: lerData(novoDe), ate: lerData(novoAte) });
  }

  const cabecalho = (
    <View>
      <Pressable onPress={onVoltar} style={estilos.alvo} accessibilityRole="button">
        <Text style={estilos.ligacao}>‹ Voltar</Text>
      </Pressable>
      <Text style={estilos.titulo} accessibilityRole="header">
        Histórico
      </Text>
      <Opcoes
        opcoes={[['todas', 'Todas'], ...REFEICOES]}
        valor={filtros.refeicao ?? 'todas'}
        onMudar={(v) => onFiltrar({ ...filtros, refeicao: v === 'todas' ? null : v })}
      />
      <Opcoes
        opcoes={PERIODOS}
        valor={filtros.periodo}
        onMudar={(periodo) => {
          setDe('');
          setAte('');
          onFiltrar({ refeicao: filtros.refeicao, periodo, de: null, ate: null });
        }}
      />
      {filtros.periodo === 'datas' && (
        <View style={estilos.datas}>
          {[['de', 'De', de], ['ate', 'Até', ate]].map(([campo, rotulo, valor]) => (
            <View key={campo} style={estilos.flex}>
              <CampoTexto
                rotulo={rotulo}
                value={valor}
                onChangeText={(t) => mudarData(campo, t)}
                placeholder="DD/MM/AAAA"
                keyboardType="number-pad"
                erro={valor.length === 10 && !lerData(valor) ? 'Data inválida' : null}
              />
            </View>
          ))}
        </View>
      )}
      {erro && (
        <Pressable onPress={onAtualizar} style={estilos.erro} accessibilityRole="button">
          <Text style={estilos.textoErro}>{erro}</Text>
          <Text style={estilos.ligacao}>Tentar novamente</Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <SectionList
      style={estilos.ecra}
      contentContainerStyle={[
        estilos.conteudo,
        { paddingTop: margens.top + 12, paddingBottom: margens.bottom + 24 },
      ]}
      sections={seccoes}
      keyExtractor={(r) => r.id}
      stickySectionHeadersEnabled={false}
      keyboardShouldPersistTaps="handled"
      // um elemento (não um componente), para os campos de data não perderem o foco
      ListHeaderComponent={cabecalho}
      refreshControl={<RefreshControl refreshing={false} onRefresh={onAtualizar} />}
      onEndReached={() => haMais && !aCarregar && !erro && onMais()}
      onEndReachedThreshold={0.4}
      renderSectionHeader={({ section }) => (
        <View style={estilos.dia}>
          <Text style={estilos.nomeDia}>{dataPorExtenso(section.dia)}</Text>
          {section.total !== null && <Text style={estilos.totalDia}>{gramas(section.total)} g</Text>}
        </View>
      )}
      renderItem={({ item }) => (
        <Pressable
          onPress={() => onAbrir(item.id)}
          style={({ pressed }) => [estilos.item, pressed && estilos.premido]}
          accessibilityRole="button"
          accessibilityHint="Editar ou apagar"
        >
          <View style={estilos.flex}>
            <Text style={estilos.nome} numberOfLines={1}>
              {item.receita?.nome ?? 'Alimento avulso'}
            </Text>
            <Text style={estilos.suave}>
              {hora(item.data_hora)} · {NOMES[item.refeicao]}
            </Text>
          </View>
          <Text style={estilos.nome}>{gramas(item.carbo_consumido_g)} g</Text>
          <Text style={estilos.seta}>›</Text>
        </Pressable>
      )}
      ListFooterComponent={
        aCarregar ? (
          <ActivityIndicator color={cores.azul} style={estilos.espera} />
        ) : haMais ? (
          <Pressable onPress={onMais} style={estilos.mais} accessibilityRole="button">
            <Text style={estilos.ligacao}>Carregar mais</Text>
          </Pressable>
        ) : null
      }
      ListEmptyComponent={
        !aCarregar && !erro && registos ? (
          <Text style={estilos.vazio}>Não há registos com estes filtros.</Text>
        ) : null
      }
    />
  );
}

const estilos = StyleSheet.create({
  ecra: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 20, width: '100%', maxWidth: 520, alignSelf: 'center' },
  flex: { flex: 1 },
  alvo: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 15 },
  titulo: { fontSize: 26, fontWeight: '800', color: cores.texto, marginBottom: 12 },
  datas: { flexDirection: 'row', gap: 12 },
  erro: { backgroundColor: cores.fundoErro, borderRadius: 12, padding: 14, gap: 8 },
  textoErro: { color: cores.erro, fontSize: 14 },
  dia: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, marginBottom: 8 },
  nomeDia: { fontSize: 14, fontWeight: '800', color: cores.texto },
  totalDia: { fontSize: 14, fontWeight: '800', color: cores.textoSuave },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 14,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: cores.linha,
  },
  premido: { backgroundColor: '#F7F9FC' },
  nome: { fontSize: 15, fontWeight: '700', color: cores.texto },
  suave: { fontSize: 13, color: cores.textoSuave, marginTop: 2 },
  seta: { fontSize: 20, color: cores.textoSuave },
  espera: { marginVertical: 20 },
  mais: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  vazio: { marginTop: 40, textAlign: 'center', color: cores.textoSuave },
});
