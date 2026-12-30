import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { cores } from '../theme/cores';

const TAMANHO = 200;
const ESPESSURA = 16;
const RAIO = (TAMANHO - ESPESSURA) / 2;
const PERIMETRO = 2 * Math.PI * RAIO;

export default function AnelProgresso({ percentagem, cor, children }) {
  const fracao = Math.min(Math.max(percentagem, 0), 100) / 100;
  return (
    <View style={estilos.caixa}>
      <Svg width={TAMANHO} height={TAMANHO} style={estilos.anel}>
        <Circle cx={TAMANHO / 2} cy={TAMANHO / 2} r={RAIO} stroke={cores.linha} strokeWidth={ESPESSURA} fill="none" />
        {fracao > 0 && (
          <Circle
            cx={TAMANHO / 2}
            cy={TAMANHO / 2}
            r={RAIO}
            stroke={cor}
            strokeWidth={ESPESSURA}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${PERIMETRO} ${PERIMETRO}`}
            strokeDashoffset={PERIMETRO * (1 - fracao)}
            transform={`rotate(-90 ${TAMANHO / 2} ${TAMANHO / 2})`}
          />
        )}
      </Svg>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: { width: TAMANHO, height: TAMANHO, alignItems: 'center', justifyContent: 'center' },
  anel: { position: 'absolute' },
});
