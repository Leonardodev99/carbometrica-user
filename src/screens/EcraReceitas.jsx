import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Botao from '../components/Botao';
import CampoTexto from '../components/CampoTexto';
import Opcoes from '../components/Opcoes';
import { cores } from '../theme/cores';
import { gramas } from '../utils/formato';

export default function EcraReceitas({
  separador, onSeparador, texto, onTexto, receitas, haMais, aCarregar, erro, onMais, onTentar, onAbrir, onNova, onIngredientes,
}) {
  const margens = useSafeAreaInsets();
  return (
    <View style={estilos.ecra}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[estilos.conteudo, { paddingTop: margens.top + 16 }]}
      >
        <View style={estilos.cabecalho}>
          <Text style={estilos.titulo} accessibilityRole="header">
            Receitas
          </Text>
          <Pressable onPress={onIngredientes} style={estilos.atalho} accessibilityRole="button">
            <Text style={estilos.ligacao}>Ingredientes ›</Text>
          </Pressable>
        </View>
        <Opcoes cheio opcoes={[['minhas', 'Minhas'], ['publicas', 'Públicas']]} valor={separador} onMudar={onSeparador} />
        <CampoTexto rotulo="Procurar pelo nome" value={texto} onChangeText={onTexto} />

        {erro && (
          <Pressable onPress={onTentar} style={estilos.erro} accessibilityRole="button">
            <Text style={estilos.textoErro}>{erro}</Text>
            <Text style={estilos.ligacao}>Tentar novamente</Text>
          </Pressable>
        )}
        {receitas?.map((r) => (
          <Pressable key={r.id} onPress={() => onAbrir(r.id)} style={estilos.item} accessibilityRole="button">
            {r.imagem_url ? (
              <Image source={{ uri: r.imagem_url }} style={estilos.foto} />
            ) : (
              <View style={[estilos.foto, estilos.semFoto]}>
                <Text style={estilos.inicial}>{r.nome[0]?.toUpperCase()}</Text>
              </View>
            )}
            <View style={estilos.flex}>
              <Text style={estilos.nome}>{r.nome}</Text>
              <Text style={estilos.suave}>
                {gramas(r.carbo_por_porcao_g)} g por porção
                {separador === 'minhas' ? ` · ${r.publica ? 'Pública' : 'Privada'}` : ''}
              </Text>
              {r.moderacao && <Text style={estilos.selo}>Ocultada</Text>}
            </View>
          </Pressable>
        ))}
        {aCarregar && <ActivityIndicator color={cores.azul} style={estilos.espera} />}
        {!aCarregar && !erro && receitas?.length === 0 && (
          <Text style={estilos.vazio}>
            {texto ? 'Nenhuma receita com esse nome.' : 'Ainda não há receitas aqui.'}
          </Text>
        )}
        {!aCarregar && haMais && (
          <Pressable onPress={onMais} style={estilos.mais} accessibilityRole="button">
            <Text style={estilos.ligacao}>Carregar mais</Text>
          </Pressable>
        )}
      </ScrollView>
      <View style={estilos.barra}>
        <Botao titulo="Nova receita" onPress={onNova} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  ecra: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 20, paddingBottom: 20, width: '100%', maxWidth: 520, alignSelf: 'center' },
  flex: { flex: 1 },
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  titulo: { fontSize: 26, fontWeight: '800', color: cores.texto },
  atalho: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 22, backgroundColor: '#EEF4FC' },
  erro: { backgroundColor: cores.fundoErro, borderRadius: 12, padding: 14, gap: 8, marginBottom: 12 },
  textoErro: { color: cores.erro, fontSize: 14 },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 15 },
  item: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    padding: 10,
    marginBottom: 8,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: cores.linha,
  },
  foto: { width: 56, height: 56, borderRadius: 10 },
  semFoto: { backgroundColor: '#EEF4FC', alignItems: 'center', justifyContent: 'center' },
  inicial: { fontSize: 22, fontWeight: '800', color: cores.azul },
  nome: { fontSize: 15, fontWeight: '700', color: cores.texto },
  suave: { fontSize: 13, color: cores.textoSuave, marginTop: 2 },
  selo: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: cores.fundoErro,
    color: cores.erro,
    fontSize: 12,
    fontWeight: '700',
  },
  espera: { marginVertical: 20 },
  vazio: { marginTop: 32, textAlign: 'center', color: cores.textoSuave },
  mais: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  barra: { paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: 1, borderTopColor: cores.linha },
});
