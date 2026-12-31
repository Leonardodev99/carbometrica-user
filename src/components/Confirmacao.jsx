import { Pressable, StyleSheet, Text, View } from 'react-native';
import { cores } from '../theme/cores';

/** Pedido de confirmação dentro do próprio ecrã */
export default function Confirmacao({ pergunta, confirmar, perigo, aOcupar, onConfirmar, onCancelar }) {
  return (
    <View style={[estilos.caixa, perigo && estilos.perigo]}>
      <Text style={estilos.pergunta}>{pergunta}</Text>
      <Pressable
        onPress={onConfirmar}
        disabled={aOcupar}
        style={[estilos.botao, perigo && { backgroundColor: cores.erro }]}
        accessibilityRole="button"
      >
        <Text style={estilos.textoBotao}>{aOcupar ? 'Aguarda…' : confirmar}</Text>
      </Pressable>
      <Pressable onPress={onCancelar} style={estilos.cancelar} accessibilityRole="button">
        <Text style={estilos.ligacao}>Cancelar</Text>
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: { marginTop: 12, borderWidth: 1.5, borderColor: cores.laranja, borderRadius: 14, padding: 14 },
  perigo: { borderColor: cores.erro, backgroundColor: cores.fundoErro },
  pergunta: { color: cores.texto, fontSize: 15, textAlign: 'center', marginBottom: 12 },
  botao: { minHeight: 48, borderRadius: 12, backgroundColor: cores.azul, alignItems: 'center', justifyContent: 'center' },
  textoBotao: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  cancelar: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 15 },
});
