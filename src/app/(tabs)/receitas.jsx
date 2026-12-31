import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { listarReceitas } from '../../api/receitas';
import { comSessao, obterUtilizador } from '../../auth/sessao';
import EcraReceitas from '../../screens/EcraReceitas';

export default function Receitas() {
  const [separador, setSeparador] = useState('minhas');
  const [texto, setTexto] = useState('');
  const [lista, setLista] = useState({ dados: null, pagina: 0, paginas: 0 });
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState(null);
  const pedido = useRef(0);

  const carregar = useCallback(
    async (page = 1, anteriores = []) => {
      const atual = ++pedido.current;
      setACarregar(true);
      setErro(null);
      try {
        const r = await comSessao((t) =>
          listarReceitas(t, { minhas: separador === 'minhas', q: texto.trim(), page })
        );
        if (atual !== pedido.current) return;
        setLista({ dados: [...anteriores, ...r.dados], pagina: r.pagina, paginas: r.paginas });
      } catch (e) {
        if (atual !== pedido.current) return;
        if (e.status === 401) router.replace('/entrada');
        else setErro(e.message);
      }
      setACarregar(false);
    },
    [separador, texto]
  );

  // Ao regressar ao separador ou mudar a pesquisa (com um pequeno atraso)
  useFocusEffect(
    useCallback(() => {
      if (!obterUtilizador()) return;
      const t = setTimeout(() => carregar(), 300);
      return () => clearTimeout(t);
    }, [carregar])
  );

  if (!obterUtilizador()) return <Redirect href="/entrada" />;

  function mudarSeparador(novo) {
    if (novo === separador) return;
    pedido.current++;
    setLista({ dados: null, pagina: 0, paginas: 0 });
    setACarregar(true);
    setSeparador(novo);
  }

  return (
    <EcraReceitas
      separador={separador}
      onSeparador={mudarSeparador}
      texto={texto}
      onTexto={setTexto}
      // "Públicas": a API devolve as públicas e as minhas, por isso tiro as minhas privadas
      receitas={separador === 'publicas' ? lista.dados?.filter((r) => r.publica) : lista.dados}
      haMais={lista.pagina < lista.paginas}
      aCarregar={aCarregar}
      erro={erro}
      onMais={() => carregar(lista.pagina + 1, lista.dados)}
      onTentar={() => carregar()}
      onAbrir={(id) => router.push({ pathname: '/receita', params: { id } })}
      onNova={() => router.push('/receita-editar')}
      onIngredientes={() => router.push('/ingredientes')}
    />
  );
}
