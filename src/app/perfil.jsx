import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { guardarPerfil, obterPerfil } from '../api/perfil';
import { comSessao, obterUtilizador } from '../auth/sessao';
import Provisorio from '../components/Provisorio';
import EcraPerfil from '../screens/EcraPerfil';
import { cores } from '../theme/cores';

export default function Perfil() {
  const [estado, setEstado] = useState({ pronto: false, perfil: null, erro: null });

  const carregar = useCallback(async () => {
    setEstado({ pronto: false, perfil: null, erro: null });
    try {
      setEstado({ pronto: true, perfil: await comSessao(obterPerfil), erro: null });
    } catch (e) {
      if (e.status === 404) setEstado({ pronto: true, perfil: null, erro: null }); // estado vazio
      else if (e.status === 401) router.replace('/entrada');
      else setEstado({ pronto: false, perfil: null, erro: e.message });
    }
  }, []);

  useEffect(() => {
    if (obterUtilizador()) carregar();
  }, [carregar]);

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
      setEstado({ pronto: true, perfil, erro: null });
    } catch (e) {
      if (e.status === 401) router.replace('/entrada');
      throw e;
    }
  }

  return <EcraPerfil perfil={estado.perfil} onGuardar={guardar} onVoltar={() => router.dismissTo('/hoje')} />;
}
