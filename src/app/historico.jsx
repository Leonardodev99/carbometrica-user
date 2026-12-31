import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { listarConsumos } from '../api/consumos';
import { comSessao, obterUtilizador } from '../auth/sessao';
import EcraHistorico from '../screens/EcraHistorico';
import { diaDeAngola } from '../utils/formato';

/** Filtros do ecrã -> parâmetros da API (dias de Angola) */
function parametros({ periodo, de, ate, refeicao }) {
  const p = {};
  if (refeicao) p.refeicao = refeicao;
  if (periodo === '7' || periodo === '30') {
    p.de = diaDeAngola(Date.now() - (Number(periodo) - 1) * 24 * 3600 * 1000);
    p.ate = diaDeAngola();
  } else if (periodo === 'datas') {
    if (de) p.de = de;
    if (ate) p.ate = ate;
  }
  return p;
}

export default function Historico() {
  const [filtros, setFiltros] = useState({ periodo: 'tudo', refeicao: null, de: null, ate: null });
  const [lista, setLista] = useState({ registos: null, pagina: 0, paginas: 0 });
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState(null);
  const pedido = useRef(0); // para ignorar respostas antigas
  const carregadas = useRef(1);
  const chave = JSON.stringify(parametros(filtros));

  /** Pede as páginas de "primeira" até "ultima" e junta-as ao que já havia. */
  const carregar = useCallback(
    async (primeira, ultima, anteriores = []) => {
      const atual = ++pedido.current;
      setACarregar(true);
      setErro(null);
      try {
        let registos = anteriores;
        let resposta;
        for (let page = primeira; page <= ultima; page++) {
          resposta = await comSessao((t) => listarConsumos(t, { ...JSON.parse(chave), page }));
          const vistos = new Set(registos.map((r) => r.id));
          registos = [...registos, ...resposta.dados.filter((r) => !vistos.has(r.id))];
          if (page >= resposta.paginas) break;
        }
        if (atual !== pedido.current) return;
        carregadas.current = Math.max(1, Math.min(ultima, resposta.paginas));
        setLista({ registos, pagina: carregadas.current, paginas: resposta.paginas });
      } catch (e) {
        if (atual !== pedido.current) return;
        if (e.status === 401) router.replace('/entrada');
        else setErro(e.message);
      }
      setACarregar(false);
    },
    [chave]
  );

  // Ao regressar de uma edição, volta a pedir as páginas que já estavam visíveis
  useFocusEffect(
    useCallback(() => {
      if (obterUtilizador()) carregar(1, carregadas.current);
    }, [carregar])
  );

  if (!obterUtilizador()) return <Redirect href="/entrada" />;

  function filtrar(novos) {
    if (JSON.stringify(parametros(novos)) !== chave) {
      pedido.current++;
      carregadas.current = 1;
      setLista({ registos: null, pagina: 0, paginas: 0 });
      setACarregar(true);
    }
    setFiltros(novos);
  }

  return (
    <EcraHistorico
      filtros={filtros}
      onFiltrar={filtrar}
      registos={lista.registos}
      haMais={lista.pagina < lista.paginas}
      aCarregar={aCarregar}
      erro={erro}
      onMais={() => carregar(lista.pagina + 1, lista.pagina + 1, lista.registos)}
      onAtualizar={() => carregar(1, carregadas.current)}
      onAbrir={(id) => router.push({ pathname: '/editar-registo', params: { id } })}
      onVoltar={() => router.dismissTo('/hoje')}
    />
  );
}
