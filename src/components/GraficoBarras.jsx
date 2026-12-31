import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Line, Path, Rect, Text as TextoSvg } from 'react-native-svg';
import { cores } from '../theme/cores';
import { dataPorExtenso, gramas } from '../utils/formato';

const ALTURA = 220;
const MARGEM = { topo: 10, base: 24, esquerda: 34 };
// na web o texto do SVG sai com serifas; no telemóvel usa a letra do sistema
const LETRA = Platform.OS === 'web' ? 'sans-serif' : undefined;
const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/** Topo "redondo" do eixo */
function topoDoEixo(valor) {
  const passo = valor <= 100 ? 20 : valor <= 300 ? 50 : 100;
  return Math.max(Math.ceil(valor / passo) * passo, 20);
}

function rotuloDoDia(data, total) {
  const d = new Date(`${data}T00:00:00Z`);
  return total <= 7 ? DIAS_CURTOS[d.getUTCDay()] : String(d.getUTCDate());
}

/** Barra com o topo arredondado e a base direita */
function barra(x, y, largura, altura) {
  const r = Math.min(4, altura, largura / 2);
  return `M${x} ${y + altura}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + largura - r}Q${x + largura} ${y} ${x + largura} ${y + r}V${y + altura}Z`;
}

/** @param {{ dias: object[], meta: number|null, escolhido: string, onEscolher: (data: string) => void }} props */
export default function GraficoBarras({ dias, meta, escolhido, onEscolher }) {
  const [largura, setLargura] = useState(0);
  const alturaUtil = ALTURA - MARGEM.topo - MARGEM.base;
  const maximo = topoDoEixo(Math.max(meta ?? 0, ...dias.map((d) => d.total_g)));
  const coluna = (largura - MARGEM.esquerda) / dias.length;
  const larguraBarra = Math.max(Math.min(coluna - 3, 24), 2);
  const y = (v) => MARGEM.topo + alturaUtil * (1 - v / maximo);
  const saltar = dias.length <= 7 ? 1 : dias.length <= 14 ? 2 : 5;

  return (
    <View style={estilos.caixa} onLayout={(e) => setLargura(e.nativeEvent.layout.width)}>
      {largura > 0 && (
        <>
          <Svg width={largura} height={ALTURA}>
            {[0, maximo / 2, maximo].map((v) => (
              <Line key={v} x1={MARGEM.esquerda} x2={largura} y1={y(v)} y2={y(v)} stroke={cores.linha} strokeWidth={1} />
            ))}
            {[0, maximo / 2, maximo].map((v) => (
              <TextoSvg key={v} x={MARGEM.esquerda - 6} y={y(v) + 4} fontSize={11} fontFamily={LETRA} fill={cores.textoSuave} textAnchor="end">
                {gramas(v)}
              </TextoSvg>
            ))}
            {dias.map((d, i) => {
              const x = MARGEM.esquerda + i * coluna;
              return (
                d.data === escolhido && (
                  <Rect key={d.data} x={x} y={MARGEM.topo} width={coluna} height={alturaUtil} fill="#EEF2F8" />
                )
              );
            })}
            {dias.map((d, i) =>
              d.total_g > 0 ? (
                <Path
                  key={d.data}
                  d={barra(
                    MARGEM.esquerda + i * coluna + (coluna - larguraBarra) / 2,
                    y(d.total_g),
                    larguraBarra,
                    y(0) - y(d.total_g)
                  )}
                  fill={d.acima_da_meta ? cores.erro : cores.azul}
                />
              ) : null
            )}
            {meta !== null && (
              <Line
                x1={MARGEM.esquerda}
                x2={largura}
                y1={y(meta)}
                y2={y(meta)}
                stroke={cores.texto}
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
            )}
            {dias.map((d, i) =>
              // conta a partir de hoje, para o último dia ter sempre rótulo
              (dias.length - 1 - i) % saltar === 0 ? (
                <TextoSvg
                  key={d.data}
                  x={MARGEM.esquerda + i * coluna + coluna / 2}
                  y={ALTURA - 8}
                  fontSize={11} fontFamily={LETRA}
                  fill={cores.textoSuave}
                  textAnchor="middle"
                >
                  {rotuloDoDia(d.data, dias.length)}
                </TextoSvg>
              ) : null
            )}
          </Svg>
          {/* Zonas de toque: a coluna inteira, maior do que a barra */}
          <View style={estilos.toques}>
            {dias.map((d) => (
              <Pressable
                key={d.data}
                style={estilos.toque}
                onPress={() => onEscolher(d.data)}
                onHoverIn={() => onEscolher(d.data)}
                accessibilityRole="button"
                accessibilityLabel={`${dataPorExtenso(d.data)}: ${gramas(d.total_g)} gramas${d.acima_da_meta ? ', acima da meta' : ''}`}
              />
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: { height: ALTURA },
  toques: { position: 'absolute', top: 0, bottom: 0, left: MARGEM.esquerda, right: 0, flexDirection: 'row' },
  toque: { flex: 1 },
});
