import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import Botao from '../components/Botao';
import Formulario from '../components/Formulario';
import Ligacao from '../components/Ligacao';
import { cores } from '../theme/cores';

const ESPERA_REENVIO_S = 60;

export default function EcraCodigo({ email, esperaInicial, onConfirmar, onReenviar, onVoltar }) {
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState(null);
  const [info, setInfo] = useState(null);
  const [aCarregar, setACarregar] = useState(false);
  const [espera, setEspera] = useState(esperaInicial ? ESPERA_REENVIO_S : 0);
  const emCurso = useRef(false);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  async function confirmar(valor = codigo) {
    if (emCurso.current) return;
    setInfo(null);
    if (valor.length !== 6) return setErro('O código tem 6 dígitos');
    setErro(null);
    emCurso.current = true;
    setACarregar(true);
    try {
      await onConfirmar(valor);
    } catch (e) {
      setErro(e.message);
      setCodigo('');
    } finally {
      emCurso.current = false;
      setACarregar(false);
    }
  }

  function mudar(texto) {
    const digitos = texto.replace(/\D/g, '').slice(0, 6);
    setCodigo(digitos);
    if (digitos.length === 6) confirmar(digitos); // confirma sozinho no 6.º dígito
  }

  async function reenviar() {
    setErro(null);
    setInfo(null);
    setEspera(ESPERA_REENVIO_S);
    try {
      await onReenviar();
      setCodigo('');
      setInfo('Se a conta estiver por confirmar, enviámos um novo código.');
    } catch (e) {
      setEspera(0);
      setErro(e.message);
    }
  }

  return (
    <Formulario
      titulo="Confirma o teu email"
      subtitulo={`Escreve o código de 6 dígitos enviado para ${email}. É válido durante 15 minutos.`}
      erro={erro}
    >
      <TextInput
        style={estilos.codigo}
        value={codigo}
        onChangeText={mudar}
        accessibilityLabel="Código de 6 dígitos"
        placeholder="000000"
        placeholderTextColor="#C5CEDB"
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        autoFocus
      />
      {info && (
        <Text style={estilos.info} accessibilityLiveRegion="polite">
          {info}
        </Text>
      )}
      <Botao titulo="Confirmar" aCarregar={aCarregar} onPress={() => confirmar()} />
      <Ligacao
        titulo={espera > 0 ? `Reenviar código dentro de ${espera} s` : 'Reenviar código'}
        onPress={reenviar}
        desativada={espera > 0 || aCarregar}
      />
      <Ligacao titulo="Voltar" onPress={onVoltar} />
    </Formulario>
  );
}

const estilos = StyleSheet.create({
  codigo: {
    minHeight: 64,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: cores.linha,
    borderRadius: 12,
    backgroundColor: '#F7F9FC',
    textAlign: 'center',
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: 10,
    color: cores.texto,
  },
  info: { marginBottom: 16, color: cores.sucesso, fontSize: 14, textAlign: 'center' },
});
