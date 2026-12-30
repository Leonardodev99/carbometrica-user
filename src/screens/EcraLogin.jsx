import { useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Botao from '../components/Botao';
import CampoTexto from '../components/CampoTexto';
import { cores } from '../theme/cores';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EcraLogin({ sucesso, onEntrar, onEsqueciSenha, onCriarConta }) {
  const margens = useSafeAreaInsets();
  const campoSenha = useRef(null);
  const emCurso = useRef(false);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState(null);
  const [aCarregar, setACarregar] = useState(false);

  async function submeter() {
    if (emCurso.current) return; // evita pedidos duplicados
    const emailLimpo = email.trim().toLowerCase();
    const novos = {};
    if (!EMAIL_VALIDO.test(emailLimpo)) novos.email = 'Escreve um email válido';
    if (!senha) novos.senha = 'Escreve a tua senha';
    setErros(novos);
    setErroGeral(null);
    if (Object.keys(novos).length) return;

    emCurso.current = true;
    setACarregar(true);
    try {
      await onEntrar(emailLimpo, senha);
    } catch (e) {
      setErroGeral(e.message); // a mensagem da API pode ser mostrada tal como vem
    } finally {
      emCurso.current = false;
      setACarregar(false);
    }
  }

  return (
    <KeyboardAvoidingView style={estilos.ecra} behavior="padding">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          estilos.conteudo,
          { paddingTop: margens.top + 32, paddingBottom: margens.bottom + 24 },
        ]}
      >
        <Image source={require('../../assets/logo.png')} style={estilos.logo} />
        <Text style={estilos.titulo} accessibilityRole="header">
          Bem-vindo de volta
        </Text>
        <Text style={estilos.subtitulo}>Entra para registar as tuas refeições</Text>

        {sucesso && !erroGeral && (
          <View style={estilos.sucesso} accessibilityLiveRegion="polite">
            <Text style={estilos.textoSucesso}>{sucesso}</Text>
          </View>
        )}

        {erroGeral && (
          <View style={estilos.aviso} accessibilityRole="alert" accessibilityLiveRegion="polite">
            <Text style={estilos.textoAviso}>{erroGeral}</Text>
          </View>
        )}

        <CampoTexto
          rotulo="Email"
          value={email}
          onChangeText={setEmail}
          erro={erros.email}
          placeholder="nome@exemplo.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
          returnKeyType="next"
          onSubmitEditing={() => campoSenha.current?.focus()}
        />
        <CampoTexto
          ref={campoSenha}
          rotulo="Senha"
          senha
          value={senha}
          onChangeText={setSenha}
          erro={erros.senha}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submeter}
        />

        <Pressable onPress={() => onEsqueciSenha(email.trim().toLowerCase())} style={estilos.esqueci} accessibilityRole="link">
          <Text style={estilos.ligacao}>Esqueci-me da senha</Text>
        </Pressable>

        <Botao titulo="Entrar" aCarregar={aCarregar} onPress={submeter} />

        <View style={estilos.rodape}>
          <Text style={estilos.textoRodape}>Ainda não tens conta?</Text>
          <Pressable onPress={onCriarConta} style={estilos.alvo} accessibilityRole="link">
            <Text style={estilos.ligacao}>Criar conta</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  ecra: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { flexGrow: 1, paddingHorizontal: 24, width: '100%', maxWidth: 480, alignSelf: 'center' },
  logo: { width: 96, height: 96, resizeMode: 'contain', alignSelf: 'center' },
  titulo: { marginTop: 24, fontSize: 28, fontWeight: '800', color: cores.texto, textAlign: 'center' },
  subtitulo: { marginTop: 6, marginBottom: 28, fontSize: 15, color: cores.textoSuave, textAlign: 'center' },
  aviso: { backgroundColor: cores.fundoErro, borderRadius: 12, padding: 14, marginBottom: 16 },
  textoAviso: { color: cores.erro, fontSize: 14, lineHeight: 20 },
  sucesso: { backgroundColor: cores.fundoSucesso, borderRadius: 12, padding: 14, marginBottom: 16 },
  textoSucesso: { color: cores.sucesso, fontSize: 14, lineHeight: 20 },
  esqueci: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center', marginTop: -8, marginBottom: 12 },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 14 },
  rodape: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 20 },
  textoRodape: { color: cores.textoSuave, fontSize: 14 },
  alvo: { minHeight: 44, justifyContent: 'center' },
});
