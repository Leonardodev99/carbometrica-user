import { Pressable, StyleSheet, Text } from 'react-native';
import { cores } from '../theme/cores';

export default function Ligacao({ titulo, onPress, desativada }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desativada}
      style={estilos.alvo}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!desativada }}
    >
      <Text style={[estilos.texto, desativada && estilos.desativada]}>{titulo}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  alvo: { minHeight: 44, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  texto: { color: cores.azul, fontWeight: '700', fontSize: 14 },
  desativada: { color: cores.textoSuave, fontWeight: '400' },
});
