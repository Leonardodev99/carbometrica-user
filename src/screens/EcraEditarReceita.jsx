import { useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Botao from '../components/Botao';
import CampoTexto from '../components/CampoTexto';
import PainelItem from '../components/PainelItem';
import { cores } from '../theme/cores';
import { gramas, lerNumero } from '../utils/formato';

/** receita = null enquanto ainda não foi criada */
export default function EcraEditarReceita({ receita, acoes, onVoltar }) {
  const margens = useSafeAreaInsets();
  const [campos, setCampos] = useState({
    nome: receita?.nome ?? '',
    num_porcoes: receita ? gramas(receita.num_porcoes) : '1',
    peso_final_g: receita?.peso_final_g ? gramas(receita.peso_final_g) : '',
    descricao: receita?.descricao ?? '',
    modo_preparo: receita?.modo_preparo ?? '',
  });
  const [painel, setPainel] = useState(null); // null | 'novo' | item
  const [erro, setErro] = useState(null);
  const [guardado, setGuardado] = useState(false);
  const [aOcupar, setAOcupar] = useState(null);
  const emCurso = useRef(false);

  const mudar = (campo) => (texto) => {
    setGuardado(false);
    setCampos((c) => ({ ...c, [campo]: texto }));
  };

  async function executar(tipo, acao) {
    if (emCurso.current) return;
    emCurso.current = true;
    setAOcupar(tipo);
    setErro(null);
    setGuardado(false);
    try {
      await acao();
      if (tipo === 'guardar') setGuardado(true);
    } catch (e) {
      setErro([e.message, ...(e.detalhes ?? [])].join('\n'));
    } finally {
      emCurso.current = false;
      setAOcupar(null);
    }
  }

  function guardar() {
    const nome = campos.nome.trim();
    const porcoes = lerNumero(campos.num_porcoes);
    const peso = campos.peso_final_g.trim() ? lerNumero(campos.peso_final_g) : undefined;
    if (!nome) return setErro('Dá um nome à receita.');
    if (!(porcoes > 0)) return setErro('O número de porções tem de ser maior que 0.');
    if (peso !== undefined && !(peso > 0)) return setErro('O peso final tem de ser maior que 0.');
    executar('guardar', () =>
      acoes.guardar({
        nome,
        num_porcoes: porcoes,
        peso_final_g: peso,
        descricao: campos.descricao.trim(),
        modo_preparo: campos.modo_preparo.trim(),
      })
    );
  }

  return (
    <KeyboardAvoidingView style={estilos.ecra} behavior="padding">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          estilos.conteudo,
          { paddingTop: margens.top + 12, paddingBottom: margens.bottom + 32 },
        ]}
      >
        <Pressable onPress={onVoltar} style={estilos.alvo} accessibilityRole="button">
          <Text style={estilos.ligacao}>‹ Voltar</Text>
        </Pressable>
        <Text style={estilos.titulo} accessibilityRole="header">
          {receita ? 'Editar receita' : 'Nova receita'}
        </Text>

        <CampoTexto rotulo="Nome" value={campos.nome} onChangeText={mudar('nome')} />
        <View style={estilos.linha}>
          <View style={estilos.flex}>
            <CampoTexto rotulo="Porções" value={campos.num_porcoes} onChangeText={mudar('num_porcoes')} keyboardType="decimal-pad" />
          </View>
          <View style={estilos.flex}>
            <CampoTexto rotulo="Peso final (g)" value={campos.peso_final_g} onChangeText={mudar('peso_final_g')} keyboardType="decimal-pad" placeholder="Opcional" />
          </View>
        </View>
        <CampoTexto rotulo="Descrição" value={campos.descricao} onChangeText={mudar('descricao')} multiline />
        <CampoTexto rotulo="Modo de preparo" value={campos.modo_preparo} onChangeText={mudar('modo_preparo')} multiline />

        {erro && (
          <Text style={estilos.erro} accessibilityRole="alert">
            {erro}
          </Text>
        )}
        {guardado && <Text style={estilos.sucesso}>Receita guardada.</Text>}
        <Botao
          titulo={receita ? 'Guardar dados' : 'Criar receita'}
          aCarregar={aOcupar === 'guardar'}
          onPress={guardar}
        />

        {!receita ? (
          <Text style={estilos.suave}>Depois de criar, adicionas os ingredientes e a foto.</Text>
        ) : (
          <>
            <Text style={estilos.seccao}>Ingredientes</Text>
            <Text style={estilos.suave}>
              {gramas(receita.carbo_total_g)} g no total · {gramas(receita.carbo_por_porcao_g)} g por porção
            </Text>
            {receita.itens.map((i) => (
              <Pressable key={i.id} onPress={() => setPainel(i)} style={estilos.item} accessibilityRole="button">
                <View style={estilos.flex}>
                  <Text style={estilos.nome}>{i.ingrediente.nome_principal}</Text>
                  <Text style={estilos.suaveLinha}>
                    {i.medida ? `${gramas(i.quantidade)} × ${i.medida.descricao} · ` : ''}
                    {gramas(i.quantidade_g)} g
                  </Text>
                </View>
                <Text style={estilos.nome}>{gramas(i.carbo_g)} g</Text>
              </Pressable>
            ))}
            {painel ? (
              <PainelItem
                key={painel === 'novo' ? 'novo' : painel.id}
                item={painel === 'novo' ? null : painel}
                onGuardar={(dados) =>
                  painel === 'novo' ? acoes.adicionarItem(dados) : acoes.atualizarItem(painel.id, dados)
                }
                onRemover={painel === 'novo' ? undefined : () => acoes.removerItem(painel.id)}
                onFechar={() => setPainel(null)}
              />
            ) : (
              <Pressable onPress={() => setPainel('novo')} style={estilos.adicionar} accessibilityRole="button">
                <Text style={estilos.ligacao}>+ Adicionar ingrediente</Text>
              </Pressable>
            )}

            <Text style={estilos.seccao}>Foto</Text>
            {receita.imagem_url && <Image source={{ uri: receita.imagem_url }} style={estilos.foto} />}
            <Pressable onPress={() => executar('foto', acoes.escolherFoto)} style={estilos.adicionar} accessibilityRole="button">
              <Text style={estilos.ligacao}>
                {aOcupar === 'foto' ? 'A enviar…' : receita.imagem_url ? 'Trocar foto' : 'Escolher foto'}
              </Text>
            </Pressable>
            {receita.imagem_url && (
              <Pressable onPress={() => executar('foto', acoes.apagarFoto)} style={estilos.alvo} accessibilityRole="button">
                <Text style={[estilos.ligacao, { color: cores.erro }]}>Remover foto</Text>
              </Pressable>
            )}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  ecra: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 20, width: '100%', maxWidth: 520, alignSelf: 'center' },
  flex: { flex: 1 },
  linha: { flexDirection: 'row', gap: 12 },
  alvo: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 15 },
  titulo: { fontSize: 26, fontWeight: '800', color: cores.texto, marginBottom: 12 },
  seccao: { marginTop: 26, fontSize: 17, fontWeight: '800', color: cores.texto },
  suave: { fontSize: 13, color: cores.textoSuave, marginTop: 6, marginBottom: 8 },
  suaveLinha: { fontSize: 13, color: cores.textoSuave, marginTop: 2 },
  erro: { color: cores.erro, fontSize: 14, marginBottom: 10 },
  sucesso: { color: cores.sucesso, fontSize: 14, marginBottom: 10 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 14, marginBottom: 8, borderRadius: 12, borderWidth: 1.5, borderColor: cores.linha },
  nome: { fontSize: 15, fontWeight: '700', color: cores.texto },
  adicionar: { minHeight: 48, marginTop: 4, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: cores.azul, alignItems: 'center', justifyContent: 'center' },
  foto: { width: '100%', height: 180, borderRadius: 16, marginTop: 8, marginBottom: 8 },
});
