import { StyleSheet, TextInput } from 'react-native';
import { cores } from '../theme/cores';

export default function CampoCodigo(props) {
  return (
    <TextInput
      style={estilos.codigo}
      accessibilityLabel="Código de 6 dígitos"
      placeholder="000000"
      placeholderTextColor="#C5CEDB"
      keyboardType="number-pad"
      autoComplete="one-time-code"
      textContentType="oneTimeCode"
      {...props}
    />
  );
}

const estilos = StyleSheet.create({
  codigo: {
    minHeight: 64,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: cores.linha,
    borderRadius: 12,
    backgroundColor: '#F7F9FC',
    textAlign: 'center',
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: 10,
    color: cores.texto,
  },
});
