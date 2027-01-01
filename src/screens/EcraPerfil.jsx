import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Botao from '../components/Botao';
import CampoTexto from '../components/CampoTexto';
import Opcoes from '../components/Opcoes';
import { cores } from '../theme/cores';
import { gramas, lerNumero } from '../utils/formato';

const TIPOS = [
  ['tipo_1', 'Tipo 1'],
  ['tipo_2', 'Tipo 2'],
  ['gestacional', 'Gestacional'],
  ['pre_diabetes', 'Pré-diabetes'],
];

// [campo, rótulo, mínimo, máximo, unidade] — limites do contrato
const CAMPOS = [
  ['peso_kg', 'Peso (kg)', 1, 500, 'kg'],
  ['meta_carbo_dia_g', 'Meta diária (g de carboidratos)', 1, 1000, 'g'],
  ['meta_carbo_refeicao_g', 'Meta por refeição (g de carboidratos)', 1, 500, 'g'],
];

const paraTexto = (perfil) =>
  Object.fromEntries(CAMPOS.map(([c]) => [c, perfil?.[c] == null ? '' : gramas(perfil[c])]));

/** @param {{ perfil: object|null, onGuardar: (corpo: object) => Promise<void>, onSair: () => void }} props */
export default function EcraPerfil({ perfil, onGuardar, onNutricionista, onConta, onSair }) {
  const margens = useSafeAreaInsets();
  const [tipo, setTipo] = useState(perfil?.tipo_diabetes ?? null);
  const [textos, setTextos] = useState(() => paraTexto(perfil));
  const [erros, setErros] = useState({});
  const [erroApi, setErroApi] = useState(null);
  const [aviso, setAviso] = useState(null); // corpo à espera de confirmação
  const [guardado, setGuardado] = useState(false);
  const [aGuardar, setAGuardar] = useState(false);
  const emCurso = useRef(false);

  function limparMensagens() {
    setErroApi(null);
    setAviso(null);
    setGuardado(false);
  }

  /** Só os campos que mudaram. Devolve null se houver erros. */
  function prepararCorpo() {
    const corpo = {};
    const novos = {};
    if (tipo !== (perfil?.tipo_diabetes ?? null)) corpo.tipo_diabetes = tipo;
    for (const [campo, , min, max, unidade] of CAMPOS) {
      const texto = textos[campo].trim();
      const anterior = perfil?.[campo] ?? null;
      if (!texto) {
        // o contrato não diz como apagar um valor já guardado
        if (anterior !== null) novos[campo] = 'Para já, não é possível deixar este campo vazio';
        continue;
      }
      const n = lerNumero(texto);
      if (n === null || n < min || n > max) novos[campo] = `Entre ${min} e ${max} ${unidade}`;
      else if (texto !== paraTexto(perfil)[campo]) corpo[campo] = n;
    }
    setErros(novos);
    return Object.keys(novos).length ? null : corpo;
  }

  async function enviar(corpo) {
    if (emCurso.current) return;
    emCurso.current = true;
    setAGuardar(true);
    try {
      await onGuardar(corpo);
      setAviso(null);
      setGuardado(true);
    } catch (e) {
      setAviso(null);
      setErroApi(e);
    } finally {
      emCurso.current = false;
      setAGuardar(false);
    }
  }

  function submeter() {
    limparMensagens();
    const corpo = prepararCorpo();
    if (!corpo) return;
    if (!Object.keys(corpo).length) return setErroApi({ message: 'Não há alterações para guardar.' });
    const mudaMetas = 'meta_carbo_dia_g' in corpo || 'meta_carbo_refeicao_g' in corpo;
    if (mudaMetas && perfil?.definido_por === 'medico') return setAviso(corpo);
    enviar(corpo);
  }

  const temMetas = perfil?.meta_carbo_dia_g != null || perfil?.meta_carbo_refeicao_g != null;

  return (
    <KeyboardAvoidingView style={estilos.ecra} behavior="padding">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          estilos.conteudo,
          { paddingTop: margens.top + 12, paddingBottom: 24 },
        ]}
      >
        <Text style={estilos.titulo} accessibilityRole="header">
          Perfil de saúde
        </Text>
        <Text style={estilos.suave}>
          {!perfil
            ? 'Ainda não preencheste o teu perfil. Todos os campos são opcionais.'
            : !temMetas
              ? 'Ainda não definiste as tuas metas.'
              : perfil.definido_por === 'medico'
                ? 'Metas definidas pelo teu médico.'
                : 'Metas definidas por ti.'}
        </Text>

        <Pressable onPress={onNutricionista} style={estilos.atalho} accessibilityRole="button">
          <Text style={estilos.ligacao}>O meu nutricionista ›</Text>
        </Pressable>

        <Pressable onPress={onConta} style={[estilos.atalho, { marginTop: 8 }]} accessibilityRole="button">
          <Text style={estilos.ligacao}>A minha conta ›</Text>
        </Pressable>

        <Text style={estilos.seccao}>Tipo de diabetes</Text>
        <Opcoes
          opcoes={TIPOS}
          valor={tipo}
          onMudar={(v) => {
            limparMensagens();
            setTipo(v);
          }}
        />

        {CAMPOS.map(([campo, rotulo]) => (
          <CampoTexto
            key={campo}
            rotulo={rotulo}
            value={textos[campo]}
            onChangeText={(t) => {
              limparMensagens();
              setErros((e) => ({ ...e, [campo]: undefined }));
              setTextos((v) => ({ ...v, [campo]: t }));
            }}
            erro={erros[campo]}
            keyboardType="decimal-pad"
          />
        ))}

        <Text style={[estilos.suave, estilos.nota]}>
          Combina as metas com o teu médico ou nutricionista. A app não calcula doses de insulina.
        </Text>

        {erroApi && (
          <View style={estilos.erro} accessibilityRole="alert">
            <Text style={estilos.textoErro}>{erroApi.message}</Text>
            {erroApi.detalhes?.map((d) => (
              <Text key={d} style={estilos.textoErro}>
                • {d}
              </Text>
            ))}
          </View>
        )}
        {guardado && (
          <View style={estilos.sucesso} accessibilityLiveRegion="polite">
            <Text style={estilos.textoSucesso}>Perfil guardado.</Text>
          </View>
        )}

        {aviso ? (
          <View style={estilos.aviso} accessibilityRole="alert">
            <Text style={estilos.pergunta}>
              As metas foram definidas pelo teu médico. Queres mesmo alterá-las?
            </Text>
            <Botao titulo="Sim, alterar" aCarregar={aGuardar} onPress={() => enviar(aviso)} />
            <Pressable
              onPress={() => {
                setAviso(null);
                setTextos(paraTexto(perfil));
              }}
              style={estilos.centro}
              accessibilityRole="button"
            >
              <Text style={estilos.ligacao}>Manter as do médico</Text>
            </Pressable>
          </View>
        ) : (
          <Botao titulo="Guardar" aCarregar={aGuardar} onPress={submeter} />
        )}

        <Pressable onPress={onSair} style={estilos.sair} accessibilityRole="button">
          <Text style={estilos.textoSair}>Sair da conta</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  ecra: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 20, width: '100%', maxWidth: 520, alignSelf: 'center' },
  atalho: { minHeight: 48, marginTop: 14, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 12, backgroundColor: '#EEF4FC' },
  sair: { minHeight: 48, marginTop: 24, justifyContent: 'center', alignItems: 'center' },
  textoSair: { color: cores.erro, fontWeight: '700', fontSize: 15 },
  alvo: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  centro: { minHeight: 48, marginTop: 8, justifyContent: 'center', alignItems: 'center' },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 15 },
  titulo: { fontSize: 26, fontWeight: '800', color: cores.texto },
  suave: { fontSize: 14, color: cores.textoSuave, marginTop: 4 },
  seccao: { marginTop: 20, marginBottom: 8, fontSize: 16, fontWeight: '800', color: cores.texto },
  nota: { marginTop: 0, marginBottom: 16 },
  erro: { backgroundColor: cores.fundoErro, borderRadius: 12, padding: 14, marginBottom: 12 },
  textoErro: { color: cores.erro, fontSize: 14, lineHeight: 20 },
  sucesso: { backgroundColor: cores.fundoSucesso, borderRadius: 12, padding: 14, marginBottom: 12 },
  textoSucesso: { color: cores.sucesso, fontSize: 14 },
  aviso: { borderWidth: 1.5, borderColor: cores.laranja, borderRadius: 14, padding: 16 },
  pergunta: { color: cores.texto, fontSize: 15, fontWeight: '700', marginBottom: 14, textAlign: 'center' },
});
