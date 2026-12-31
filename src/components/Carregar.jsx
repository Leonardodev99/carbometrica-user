import { ActivityIndicator, View } from 'react-native';
import { cores } from '../theme/cores';

export default function Carregar() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', backgroundColor: cores.fundo }}>
      <ActivityIndicator size="large" color={cores.azul} />
    </View>
  );
}
