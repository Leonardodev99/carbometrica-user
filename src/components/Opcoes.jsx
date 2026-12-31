import { Pressable, StyleSheet, Text, View } from 'react-native';
import { cores } from '../theme/cores';

/** Grupo de botões de escolha única. opcoes: [[valor, rótulo]] */
export default function Opcoes({ opcoes, valor, onMudar, cheio }) {
  return (
    <View style={estilos.grupo} accessibilityRole="radiogroup">
      {opcoes.map(([chave, rotulo]) => {
        const ativo = chave === valor;
        return (
          <Pressable
            key={chave}
            onPress={() => onMudar(chave)}
            accessibilityRole="radio"
            accessibilityState={{ checked: ativo }}
            aria-checked={ativo}
            style={[estilos.opcao, cheio && estilos.cheio, ativo && estilos.ativa]}
          >
            <Text style={[estilos.texto, ativo && estilos.textoAtivo]}>{rotulo}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  grupo: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  opcao: {
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: cores.linha,
  },
  cheio: { flex: 1, borderRadius: 12, paddingHorizontal: 6 },
  ativa: { backgroundColor: cores.azul, borderColor: cores.azul },
  texto: { color: cores.texto, fontWeight: '600', fontSize: 14 },
  textoAtivo: { color: '#FFFFFF' },
});
