import { useEffect, useState } from 'react';

/** Pesquisa com atraso; ignora respostas que chegam fora de ordem. */
export default function usePesquisa(pesquisar, texto) {
  const [estado, setEstado] = useState({ dados: null, erro: null, aCarregar: true });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let atual = true;
    setEstado((e) => ({ ...e, erro: null, aCarregar: true }));
    const t = setTimeout(() => {
      pesquisar(texto.trim()).then(
        (dados) => atual && setEstado({ dados, erro: null, aCarregar: false }),
        (e) => atual && setEstado({ dados: null, erro: e.message, aCarregar: false })
      );
    }, 350);
    return () => {
      atual = false;
      clearTimeout(t);
    };
  }, [pesquisar, texto, tentativa]);

  return { ...estado, repetir: () => setTentativa((n) => n + 1) };
}
