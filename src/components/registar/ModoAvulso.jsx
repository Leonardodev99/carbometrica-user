import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { lerNumero } from '../../utils/formato';
import CampoTexto from '../CampoTexto';
import estilos from './estilosLista';

export default function ModoAvulso({ onMudar }) {
  const [texto, setTexto] = useState('');
  const n = lerNumero(texto);

  useEffect(() => {
    onMudar(n > 0 ? { corpo: { carbo_consumido_g: n }, carbo: n } : null);
  }, [n, onMudar]);

  return (
    <View>
      <CampoTexto
        rotulo="Carboidratos (g)"
        value={texto}
        onChangeText={setTexto}
        keyboardType="decimal-pad"
        placeholder="Ex.: 30"
        erro={texto && !(n > 0) ? 'Indica um número maior que 0' : null}
      />
      <Text style={estilos.suave}>Usa este modo quando já sabes os gramas, por exemplo pelo rótulo.</Text>
    </View>
  );
}
