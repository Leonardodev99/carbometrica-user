import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import * as api from '../api/vinculos';
import { comSessao, obterUtilizador } from '../auth/sessao';
import Carregar from '../components/Carregar';
import Provisorio from '../components/Provisorio';
import EcraNutricionista from '../screens/EcraNutricionista';

const voltar = () => (router.canGoBack() ? router.back() : router.replace('/perfil'));

export default function Nutricionista() {
  const [estado, setEstado] = useState({ dados: null, pagina: 0, paginas: 0, erro: null });
  const pedido = useRef(0);

  const carregar = useCallback(async (page = 1, anteriores = []) => {
    const atual = ++pedido.current;
    try {
      const r = await comSessao((t) => api.listarVinculos(t, { page }));
      if (atual === pedido.current) {
        setEstado({ dados: [...anteriores, ...r.dados], pagina: r.pagina, paginas: r.paginas, erro: null });
      }
    } catch (e) {
      if (atual !== pedido.current) return;
      if (e.status === 401) router.replace('/entrada');
      else setEstado((s) => ({ ...s, erro: e.message }));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (obterUtilizador()) carregar();
    }, [carregar])
  );

  if (!obterUtilizador()) return <Redirect href="/entrada" />;
  if (!estado.dados) {
    if (estado.erro) {
      return <Provisorio titulo={estado.erro} texto="" botao="Tentar novamente" onPress={() => carregar()} />;
    }
    return <Carregar />;
  }

  /** Depois de cada ação volta a pedir a lista, também se falhar (pode já não existir) */
  async function agir(pedidoApi) {
    try {
      const resposta = await comSessao(pedidoApi);
      await carregar();
      return resposta;
    } catch (e) {
      if (e.status === 401) router.replace('/entrada');
      else if ([403, 404, 409].includes(e.status)) await carregar();
      throw e;
    }
  }

  return (
    <EcraNutricionista
      vinculos={estado.dados}
      erro={estado.erro}
      haMais={estado.pagina < estado.paginas}
      onMais={() => carregar(estado.pagina + 1, estado.dados)}
      onConvidar={(email) => agir((t) => api.convidar(t, email))}
      onAceitar={(id) => agir((t) => api.aceitar(t, id))}
      onRemover={(id) => agir((t) => api.removerVinculo(t, id))}
      onHistorico={() => router.push('/historico-vinculos')}
      onVoltar={voltar}
    />
  );
}
