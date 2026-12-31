import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import IconeSeparador from '../../components/IconeSeparador';
import { cores } from '../../theme/cores';

const SEPARADORES = [
  ['hoje', 'Hoje'],
  ['historico', 'Histórico'],
  ['evolucao', 'Evolução'],
  ['receitas', 'Receitas'],
  ['perfil', 'Perfil'],
];

export default function Separadores() {
  const margens = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: cores.azul,
        tabBarInactiveTintColor: cores.textoSuave,
        tabBarLabelStyle: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
        tabBarStyle: { height: 62 + margens.bottom, paddingTop: 4, paddingBottom: margens.bottom + 4 },
        tabBarHideOnKeyboard: true,
      }}
    >
      {SEPARADORES.map(([nome, titulo]) => (
        <Tabs.Screen
          key={nome}
          name={nome}
          options={{ title: titulo, tabBarIcon: ({ color }) => <IconeSeparador nome={nome} cor={color} /> }}
        />
      ))}
    </Tabs>
  );
}
