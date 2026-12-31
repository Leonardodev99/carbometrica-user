import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import * as api from '../api/ingredientes';
import { comSessao, obterUtilizador } from '../auth/sessao';
import Carregar from '../components/Carregar';
import Provisorio from '../components/Provisorio';
import EcraPropor from '../screens/EcraPropor';

const voltar = () => (router.canGoBack() ? router.back() : router.replace('/ingredientes'));

export default function ProporIngrediente() {
  const { id } = useLocalSearchParams();
  const [estado, setEstado] = useState({ apoio: null, ingrediente: null, erro: null });

  const carregar = useCallback(async () => {
    try {
      const [categorias, fontes, ingrediente] = await Promise.all([
        comSessao(api.listarCategorias),
        comSessao(api.listarFontes),
        id ? comSessao((t) => api.obterIngrediente(t, id)) : null,
      ]);
      setEstado({ apoio: { categorias: categorias.dados, fontes: fontes.dados }, ingrediente, erro: null });
    } catch (e) {
      if (e.status === 401) router.replace('/entrada');
      else setEstado((s) => ({ ...s, erro: e.message }));
    }
  }, [id]);

  useEffect(() => {
    if (obterUtilizador()) carregar();
  }, [carregar]);

  if (!obterUtilizador()) return <Redirect href="/entrada" />;
  if (!estado.apoio || (id && !estado.ingrediente)) {
    if (estado.erro) return <Provisorio titulo={estado.erro} texto="" botao="Voltar" onPress={voltar} />;
    return <Carregar />;
  }

  const acrescentar = async (funcao, dados) => {
    await comSessao((t) => funcao(t, id, dados));
    await carregar();
  };

  return (
    <EcraPropor
      key={id ?? 'novo'}
      {...estado.apoio}
      ingrediente={id ? estado.ingrediente : null}
      onGuardar={async (campos) => {
        if (id) return acrescentar(api.atualizarIngrediente, campos);
        const novo = await comSessao((t) => api.proporIngrediente(t, campos));
        router.replace({ pathname: '/ingrediente-propor', params: { id: novo.id } });
      }}
      onSinonimo={(dados) => acrescentar(api.adicionarSinonimo, dados)}
      onMedida={(dados) => acrescentar(api.adicionarMedida, dados)}
      onVoltar={voltar}
    />
  );
}
