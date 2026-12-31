import Svg, { Circle, Path } from 'react-native-svg';

const DESENHOS = {
  hoje: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  historico: 'M9 6h11M9 12h11M9 18h11M4 6h.5M4 12h.5M4 18h.5',
  evolucao: 'M5 20v-7M12 20V5M19 20v-11',
  receitas: 'M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3M18 21V3c-2.500 1.500-3.500 4.500-3.500 8H18',
  perfil: 'M4.500 21c.500-4.500 3.500-7 7.500-7s7 2.500 7.500 7',
};

export default function IconeSeparador({ nome, cor, tamanho = 24 }) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none">
      {nome === 'perfil' && <Circle cx={12} cy={7.5} r={4} stroke={cor} strokeWidth={2} />}
      <Path d={DESENHOS[nome]} stroke={cor} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
