import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { resumoDoPeriodo } from '../api/consumos';
import { comSessao, obterUtilizador } from '../auth/sessao';
import EcraEvolucao from '../screens/EcraEvolucao';
import { diaDeAngola } from '../utils/formato';

export default function Evolucao() {
  const [periodo, setPeriodo] = useState(7);
  const [resumo, setResumo] = useState(null);
  const [erro, setErro] = useState(null);
  const pedido = useRef(0); // para ignorar respostas antigas

  const carregar = useCallback(async () => {
    const atual = ++pedido.current;
    setErro(null);
    const intervalo = {
      de: diaDeAngola(Date.now() - (periodo - 1) * 24 * 3600 * 1000),
      ate: diaDeAngola(),
    };
    try {
      const r = await comSessao((t) => resumoDoPeriodo(t, intervalo));
      if (atual === pedido.current) setResumo(r);
    } catch (e) {
      if (atual !== pedido.current) return;
      if (e.status === 401) router.replace('/entrada');
      else setErro(e.message);
    }
  }, [periodo]);

  useFocusEffect(
    useCallback(() => {
      if (obterUtilizador()) carregar();
    }, [carregar])
  );

  if (!obterUtilizador()) return <Redirect href="/entrada" />;

  function mudarPeriodo(novo) {
    if (novo === periodo) return;
    setResumo(null);
    setPeriodo(novo);
  }

  return (
    <EcraEvolucao
      periodo={periodo}
      onPeriodo={mudarPeriodo}
      resumo={resumo}
      erro={erro}
      onTentar={carregar}
      onVoltar={() => router.dismissTo('/hoje')}
    />
  );
}
