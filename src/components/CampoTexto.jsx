import { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { cores } from '../theme/cores';

const CampoTexto = forwardRef(function CampoTexto({ rotulo, erro, senha, ...props }, ref) {
  const [focado, setFocado] = useState(false);
  const [visivel, setVisivel] = useState(false);

  return (
    <View style={estilos.grupo}>
      <Text style={estilos.rotulo}>{rotulo}</Text>
      <View style={[estilos.caixa, focado && estilos.caixaFocada, erro && estilos.caixaErro]}>
        <TextInput
          ref={ref}
          style={estilos.input}
          accessibilityLabel={rotulo}
          placeholderTextColor="#9AA7BA"
          secureTextEntry={senha && !visivel}
          onFocus={() => setFocado(true)}
          onBlur={() => setFocado(false)}
          {...props}
        />
        {senha && (
          <Pressable
            onPress={() => setVisivel((v) => !v)}
            style={estilos.alternar}
            accessibilityRole="button"
            accessibilityLabel={visivel ? 'Esconder senha' : 'Mostrar senha'}
          >
            <Text style={estilos.textoAlternar}>{visivel ? 'Esconder' : 'Mostrar'}</Text>
          </Pressable>
        )}
      </View>
      {erro ? <Text style={estilos.erro}>{erro}</Text> : null}
    </View>
  );
});

export default CampoTexto;

const estilos = StyleSheet.create({
  grupo: { marginBottom: 16 },
  rotulo: { fontSize: 14, fontWeight: '600', color: cores.texto, marginBottom: 6 },
  caixa: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: cores.linha,
    borderRadius: 12,
    backgroundColor: '#F7F9FC',
  },
  caixaFocada: { borderColor: cores.azul, backgroundColor: cores.fundo },
  caixaErro: { borderColor: cores.erro },
  input: { flex: 1, minWidth: 0, minHeight: 52, paddingHorizontal: 14, fontSize: 16, color: cores.texto },
  alternar: { paddingHorizontal: 14, minHeight: 52, justifyContent: 'center' },
  textoAlternar: { color: cores.azul, fontWeight: '600', fontSize: 14 },
  erro: { marginTop: 4, color: cores.erro, fontSize: 13 },
});
