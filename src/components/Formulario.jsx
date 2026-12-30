import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cores } from '../theme/cores';

// Base comum dos ecrãs de formulário: título, aviso de erro e teclado
export default function Formulario({ titulo, subtitulo, erro, detalhes, children }) {
  const margens = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={estilos.ecra} behavior="padding">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          estilos.conteudo,
          { paddingTop: margens.top + 24, paddingBottom: margens.bottom + 24 },
        ]}
      >
        <Text style={estilos.titulo} accessibilityRole="header">
          {titulo}
        </Text>
        <Text style={estilos.subtitulo}>{subtitulo}</Text>
        {erro && (
          <View style={estilos.aviso} accessibilityRole="alert" accessibilityLiveRegion="polite">
            <Text style={estilos.textoAviso}>{erro}</Text>
            {detalhes?.map((d) => (
              <Text key={d} style={estilos.textoAviso}>
                • {d}
              </Text>
            ))}
          </View>
        )}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  ecra: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { flexGrow: 1, paddingHorizontal: 24, width: '100%', maxWidth: 480, alignSelf: 'center' },
  titulo: { marginTop: 16, fontSize: 28, fontWeight: '800', color: cores.texto },
  subtitulo: { marginTop: 8, marginBottom: 28, fontSize: 15, lineHeight: 22, color: cores.textoSuave },
  aviso: { backgroundColor: cores.fundoErro, borderRadius: 12, padding: 14, marginBottom: 16 },
  textoAviso: { color: cores.erro, fontSize: 14, lineHeight: 20 },
});
