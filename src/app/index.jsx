import { router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useState } from 'react';
import { restaurarSessao } from '../auth/sessao';
import EcraAbertura from '../screens/EcraAbertura';

// Tempo mínimo no ecrã, para não "piscar" quando o arranque é rápido
const TEMPO_MINIMO_MS = 1800;

export default function Abertura() {
  const [erro, setErro] = useState(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    const esperar = new Promise((resolve) => setTimeout(resolve, TEMPO_MINIMO_MS));

    Promise.all([restaurarSessao(), esperar])
      .then(([utilizador]) => {
        if (ativo) router.replace(utilizador ? '/hoje' : '/entrada');
      })
      .catch(() => {
        if (ativo) setErro('Não foi possível ligar. Verifica a tua internet.');
      });

    return () => {
      ativo = false;
    };
  }, [tentativa]);

  const tentarNovamente = () => {
    setErro(null);
    setTentativa((n) => n + 1);
  };

  const esconderSplash = useCallback(() => SplashScreen.hide(), []);

  return <EcraAbertura erro={erro} onTentarNovamente={tentarNovamente} onPronto={esconderSplash} />;
}
