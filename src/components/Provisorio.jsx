import { StyleSheet, Text, View } from 'react-native';
import { cores } from '../theme/cores';
import Botao from './Botao';

// Ecrã temporário, para a navegação já funcionar
export default function Provisorio({ titulo, texto = 'Ainda por construir', botao, onPress }) {
  return (
    <View style={estilos.ecra}>
      <Text style={estilos.titulo}>{titulo}</Text>
      <Text style={estilos.texto}>{texto}</Text>
      <Botao titulo={botao} onPress={onPress} />
    </View>
  );
}

const estilos = StyleSheet.create({
  ecra: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: cores.fundo },
  titulo: { fontSize: 22, fontWeight: '800', color: cores.texto, textAlign: 'center' },
  texto: { marginTop: 6, marginBottom: 24, color: cores.textoSuave, textAlign: 'center' },
});
