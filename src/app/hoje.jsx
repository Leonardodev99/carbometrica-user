import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { resumoDoDia } from '../api/consumos';
import { obterPerfil } from '../api/perfil';
import { comSessao, obterUtilizador, sair } from '../auth/sessao';
import EcraHoje from '../screens/EcraHoje';

export default function Hoje() {
  const utilizador = obterUtilizador();
  const [dados, setDados] = useState({ resumo: null, perfil: null });
  const [erro, setErro] = useState(null);
  const [aAtualizar, setAAtualizar] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const [resumo, perfil] = await Promise.all([
        comSessao(resumoDoDia),
        comSessao(obterPerfil).catch((e) => {
          if (e.status === 404) return null; // sem perfil é um estado vazio, não um erro
          throw e;
        }),
      ]);
      setDados({ resumo, perfil });
      setErro(null);
    } catch (e) {
      if (e.status === 401) router.replace('/entrada');
      else setErro(e.message);
    }
  }, []);

  // Volta a pedir os dados sempre que se regressa a este ecrã (os totais mudam)
  useFocusEffect(
    useCallback(() => {
      if (obterUtilizador()) carregar();
    }, [carregar])
  );

  if (!utilizador) return <Redirect href="/entrada" />;

  async function atualizar() {
    setAAtualizar(true);
    setErro(null);
    await carregar();
    setAAtualizar(false);
  }

  async function terminar() {
    await sair();
    router.replace('/entrada');
  }

  return (
    <EcraHoje
      nome={utilizador.nome}
      {...dados}
      erro={erro}
      aAtualizar={aAtualizar}
      onAtualizar={atualizar}
      onRegistar={() => router.push('/registar')}
      onDefinirMetas={() => router.push('/perfil')}
      onHistorico={() => router.push('/historico')}
      onEvolucao={() => router.push('/evolucao')}
      onSair={terminar}
    />
  );
}
