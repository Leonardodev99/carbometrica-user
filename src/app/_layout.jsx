import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

// Mantém o splash nativo até o ecrã de abertura estar desenhado
SplashScreen.preventAutoHideAsync();

export default function Layout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />
      <StatusBar style="dark" />
    </>
  );
}
