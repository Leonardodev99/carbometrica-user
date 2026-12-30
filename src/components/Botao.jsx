import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { cores } from '../theme/cores';

export default function Botao({ titulo, aCarregar, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={aCarregar}
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ busy: !!aCarregar, disabled: !!aCarregar }}
      style={({ pressed }) => [estilos.botao, (pressed || aCarregar) && estilos.premido]}
    >
      {aCarregar ? <ActivityIndicator color="#FFFFFF" /> : <Text style={estilos.texto}>{titulo}</Text>}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  botao: {
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: cores.azul,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premido: { backgroundColor: cores.azulEscuro },
  texto: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
