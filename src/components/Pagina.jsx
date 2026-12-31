import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cores } from '../theme/cores';

/** Base dos ecrãs com "Voltar" e título */
export default function Pagina({ titulo, onVoltar, children }) {
  const margens = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={estilos.ecra} behavior="padding">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          estilos.conteudo,
          { paddingTop: margens.top + 12, paddingBottom: margens.bottom + 32 },
        ]}
      >
        <Pressable onPress={onVoltar} style={estilos.alvo} accessibilityRole="button">
          <Text style={estilos.ligacao}>‹ Voltar</Text>
        </Pressable>
        <Text style={estilos.titulo} accessibilityRole="header">
          {titulo}
        </Text>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  ecra: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 20, width: '100%', maxWidth: 520, alignSelf: 'center' },
  alvo: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 15 },
  titulo: { fontSize: 26, fontWeight: '800', color: cores.texto, marginBottom: 12 },
});
