import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cores } from '../theme/cores';

// Igual ao "imageWidth" do splash nativo (app.json), para a passagem não se notar
const TAMANHO_LOGO = 150;
const LARGURA_BARRA = 160;
const LARGURA_TRACO = 64;

/**
 * @param {{ erro?: string | null, onTentarNovamente?: () => void, onPronto?: () => void }} props
 */
export default function EcraAbertura({ erro, onTentarNovamente, onPronto }) {
  const margens = useSafeAreaInsets();
  const entrada = useRef(new Animated.Value(0)).current;
  const progresso = useRef(new Animated.Value(0)).current;
  const [semMovimento, setSemMovimento] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setSemMovimento);
    Animated.timing(entrada, {
      toValue: 1,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [entrada]);

  useEffect(() => {
    if (erro || semMovimento) return;
    progresso.setValue(0);
    const ciclo = Animated.loop(
      Animated.timing(progresso, {
        toValue: 1,
        duration: 1100,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      })
    );
    ciclo.start();
    return () => ciclo.stop();
  }, [erro, semMovimento, progresso]);

  const subir = entrada.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });
  const deslizar = progresso.interpolate({
    inputRange: [0, 1],
    outputRange: [-LARGURA_TRACO, LARGURA_BARRA],
  });

  return (
    <View style={estilos.ecra} onLayout={onPronto}>
      {/* O logótipo fica no centro exato, tal como no splash nativo */}
      <Image
        source={require('../../assets/logo.png')}
        style={estilos.logo}
        accessibilityLabel="Logótipo CarboMétrica"
      />

      <Animated.View style={[estilos.titulos, { opacity: entrada, transform: [{ translateY: subir }] }]}>
        <Text style={estilos.nome}>
          Carbo<Text style={estilos.nomeDestaque}>Métrica</Text>
        </Text>
        <Text style={estilos.lema}>Os teus carboidratos, sob controlo</Text>

        {erro ? (
          <View style={estilos.blocoErro} accessibilityLiveRegion="polite">
            <Text style={estilos.textoErro}>{erro}</Text>
            <Pressable
              onPress={onTentarNovamente}
              accessibilityRole="button"
              style={({ pressed }) => [estilos.botao, pressed && estilos.botaoPremido]}
            >
              <Text style={estilos.textoBotao}>Tentar novamente</Text>
            </Pressable>
          </View>
        ) : (
          <View style={estilos.barra} accessibilityRole="progressbar" accessibilityLabel="A carregar">
            <Animated.View
              style={[estilos.traco, { transform: [{ translateX: semMovimento ? 48 : deslizar }] }]}
            />
          </View>
        )}
      </Animated.View>

      <Text style={[estilos.rodape, { bottom: margens.bottom + 24 }]}>
        Não substitui o acompanhamento médico
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  ecra: { flex: 1, backgroundColor: cores.fundo, alignItems: 'center', justifyContent: 'center' },
  logo: { width: TAMANHO_LOGO, height: TAMANHO_LOGO, resizeMode: 'contain' },
  titulos: {
    position: 'absolute',
    top: '50%',
    marginTop: TAMANHO_LOGO / 2 + 20,
    left: 32,
    right: 32,
    alignItems: 'center',
  },
  nome: { fontSize: 32, fontWeight: '800', color: cores.azul, letterSpacing: -0.5 },
  nomeDestaque: { color: cores.laranja },
  lema: { marginTop: 6, fontSize: 15, color: cores.textoSuave, textAlign: 'center' },
  barra: {
    marginTop: 32,
    width: LARGURA_BARRA,
    height: 4,
    borderRadius: 2,
    backgroundColor: cores.linha,
    overflow: 'hidden',
  },
  traco: { width: LARGURA_TRACO, height: 4, borderRadius: 2, backgroundColor: cores.laranja },
  blocoErro: { marginTop: 24, alignItems: 'center' },
  textoErro: { fontSize: 14, color: cores.texto, textAlign: 'center' },
  botao: {
    marginTop: 14,
    backgroundColor: cores.azul,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  botaoPremido: { backgroundColor: cores.azulEscuro },
  textoBotao: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  rodape: { position: 'absolute', fontSize: 12, color: cores.textoSuave },
});
