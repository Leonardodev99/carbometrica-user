import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { guardarPerfil, obterPerfil } from '../../api/perfil';
import { comSessao, obterUtilizador, sair } from '../../auth/sessao';
import Provisorio from '../../components/Provisorio';
import EcraPerfil from '../../screens/EcraPerfil';
import { cores } from '../../theme/cores';

export default function Perfil() {
  const [estado, setEstado] = useState({ pronto: false, perfil: null, erro: null });

  const atual = useRef(null); // o que o formulário está a mostrar
  const versao = useRef(0);

  // Volta a pedir ao regressar ao separador, mas só refaz o formulário se algo mudou
  const carregar = useCallback(async () => {
    let perfil = null;
    try {
      perfil = await comSessao(obterPerfil);
    } catch (e) {
      if (e.status === 401) return router.replace('/entrada');
      if (e.status !== 404) return setEstado({ pronto: false, perfil: null, erro: e.message });
    }
    const novo = JSON.stringify(perfil);
    if (novo !== atual.current) versao.current++;
    atual.current = novo;
    setEstado({ pronto: true, perfil, erro: null });
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (obterUtilizador()) carregar();
    }, [carregar])
  );

  if (!obterUtilizador()) return <Redirect href="/entrada" />;
  if (estado.erro) {
    return <Provisorio titulo={estado.erro} texto="" botao="Tentar novamente" onPress={carregar} />;
  }
  if (!estado.pronto) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: cores.fundo }}>
        <ActivityIndicator size="large" color={cores.azul} />
      </View>
    );
  }

  async function guardar(corpo) {
    try {
      const perfil = await comSessao((t) => guardarPerfil(t, corpo));
      atual.current = JSON.stringify(perfil);
      setEstado({ pronto: true, perfil, erro: null });
    } catch (e) {
      if (e.status === 401) router.replace('/entrada');
      throw e;
    }
  }

  async function terminar() {
    await sair();
    router.replace('/entrada');
  }

  return (
    <EcraPerfil
      key={versao.current}
      perfil={estado.perfil}
      onGuardar={guardar}
      onNutricionista={() => router.push('/nutricionista')}
      onConta={() => router.push('/conta')}
      onSair={terminar}
    />
  );
}
