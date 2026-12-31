import { useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Botao from '../components/Botao';
import CampoTexto from '../components/CampoTexto';
import Confirmacao from '../components/Confirmacao';
import { cores } from '../theme/cores';
import { gramas } from '../utils/formato';

export default function EcraReceita({ receita, minha, acoes, onVoltar }) {
  const margens = useSafeAreaInsets();
  const [painel, setPainel] = useState(null); // 'apagar' | 'publicar' | 'denunciar'
  const [motivo, setMotivo] = useState('');
  const [mensagem, setMensagem] = useState(null); // { texto, erro }
  const [aOcupar, setAOcupar] = useState(false);
  const emCurso = useRef(false);
  const { moderacao } = receita;

  async function executar(acao, sucesso) {
    if (emCurso.current) return;
    emCurso.current = true;
    setAOcupar(true);
    setMensagem(null);
    try {
      await acao();
      setPainel(null);
      if (sucesso) setMensagem({ texto: sucesso });
    } catch (e) {
      setMensagem({ texto: e.message, erro: true });
    } finally {
      emCurso.current = false;
      setAOcupar(false);
    }
  }

  const Acao = ({ titulo, onPress, perigo }) => (
    <Pressable onPress={onPress} disabled={aOcupar} style={estilos.acao} accessibilityRole="button">
      <Text style={[estilos.ligacao, perigo && { color: cores.erro }]}>{titulo}</Text>
    </Pressable>
  );

  return (
    <KeyboardAvoidingView style={estilos.ecra} behavior="padding">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          estilos.conteudo,
          { paddingTop: margens.top + 12, paddingBottom: margens.bottom + 24 },
        ]}
      >
        <Pressable onPress={onVoltar} style={estilos.voltar} accessibilityRole="button">
          <Text style={estilos.ligacao}>‹ Voltar</Text>
        </Pressable>
        {receita.imagem_url && <Image source={{ uri: receita.imagem_url }} style={estilos.foto} />}
        <Text style={estilos.titulo} accessibilityRole="header">
          {receita.nome}
        </Text>
        <Text style={estilos.suave}>
          {minha ? (receita.publica ? 'Minha · pública' : 'Minha · privada') : `De ${receita.autor.nome}`}
        </Text>
        {receita.descricao ? <Text style={estilos.texto}>{receita.descricao}</Text> : null}

        {moderacao && (
          <View style={estilos.ocultada}>
            <Text style={estilos.tituloOcultada}>Ocultada pelo administrador</Text>
            <Text style={estilos.texto}>{moderacao.motivo}</Text>
            {moderacao.revisao_pedida_em ? (
              <Text style={estilos.suave}>Revisão pedida. Aguarda a resposta.</Text>
            ) : (
              <>
                <Text style={estilos.suave}>Corrige a receita e depois pede a revisão.</Text>
                <Acao titulo="Pedir revisão" onPress={() => executar(acoes.pedirRevisao, 'Revisão pedida.')} />
              </>
            )}
          </View>
        )}

        <View style={estilos.cartoes}>
          <View style={estilos.cartao}>
            <Text style={estilos.valor}>{gramas(receita.carbo_por_porcao_g)} g</Text>
            <Text style={estilos.suave}>
              por porção
              {receita.peso_por_porcao_g ? ` (${gramas(receita.peso_por_porcao_g)} g)` : ''}
            </Text>
          </View>
          <View style={estilos.cartao}>
            <Text style={estilos.valor}>{gramas(receita.carbo_total_g)} g</Text>
            <Text style={estilos.suave}>
              no total · {gramas(receita.num_porcoes)} {receita.num_porcoes === 1 ? 'porção' : 'porções'}
            </Text>
          </View>
        </View>
        {receita.percentagem_da_meta !== null && (
          <Text style={[estilos.meta, receita.percentagem_da_meta > 100 && { color: cores.erro }]}>
            Uma porção ocupa {receita.percentagem_da_meta}% da tua meta por refeição
          </Text>
        )}

        <Botao titulo="Registar consumo" onPress={acoes.registar} />

        <Text style={estilos.seccao}>Ingredientes</Text>
        {receita.itens.length === 0 && <Text style={estilos.suave}>Ainda sem ingredientes.</Text>}
        {receita.itens.map((i) => (
          <View key={i.id} style={estilos.linha}>
            <View style={estilos.flex}>
              <Text style={estilos.texto}>
                {i.ingrediente.nome_principal} ({i.ingrediente.estado})
              </Text>
              <Text style={estilos.suave}>
                {i.medida ? `${gramas(i.quantidade)} × ${i.medida.descricao} · ` : ''}
                {gramas(i.quantidade_g)} g
              </Text>
            </View>
            <Text style={estilos.texto}>{gramas(i.carbo_g)} g</Text>
          </View>
        ))}
        {receita.modo_preparo ? (
          <>
            <Text style={estilos.seccao}>Modo de preparo</Text>
            <Text style={estilos.texto}>{receita.modo_preparo}</Text>
          </>
        ) : null}

        {mensagem && (
          <Text
            style={[estilos.mensagem, mensagem.erro && estilos.mensagemErro]}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            {mensagem.texto}
          </Text>
        )}

        <View style={estilos.acoes}>
          {minha && <Acao titulo="Editar" onPress={acoes.editar} />}
          {minha && !receita.publica && !moderacao && <Acao titulo="Publicar" onPress={() => setPainel('publicar')} />}
          <Acao titulo="Duplicar" onPress={() => executar(acoes.duplicar)} />
          {!minha && <Acao titulo="Denunciar" perigo onPress={() => setPainel('denunciar')} />}
          {minha && <Acao titulo="Apagar" perigo onPress={() => setPainel('apagar')} />}
        </View>

        {painel === 'publicar' && (
          <Confirmacao
            pergunta="Todos vão poder ver esta receita. A app não permite voltar a torná-la privada."
            confirmar="Publicar"
            aOcupar={aOcupar}
            onConfirmar={() => executar(acoes.publicar, 'Receita publicada.')}
            onCancelar={() => setPainel(null)}
          />
        )}
        {painel === 'apagar' && (
          <Confirmacao
            perigo
            pergunta="Apagar esta receita? Os consumos já registados mantêm-se."
            confirmar="Sim, apagar"
            aOcupar={aOcupar}
            onConfirmar={() => executar(acoes.apagar)}
            onCancelar={() => setPainel(null)}
          />
        )}
        {painel === 'denunciar' && (
          <View style={estilos.denuncia}>
            <CampoTexto rotulo="Porque denuncias esta receita?" value={motivo} onChangeText={setMotivo} multiline />
            <Botao
              titulo="Enviar denúncia"
              aCarregar={aOcupar}
              onPress={() =>
                motivo.trim()
                  ? executar(() => acoes.denunciar(motivo.trim()), 'Denúncia enviada.')
                  : setMensagem({ texto: 'Escreve o motivo.', erro: true })
              }
            />
            <Acao titulo="Cancelar" onPress={() => setPainel(null)} />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  ecra: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 20, width: '100%', maxWidth: 520, alignSelf: 'center' },
  flex: { flex: 1 },
  voltar: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 15 },
  foto: { width: '100%', height: 180, borderRadius: 16, marginBottom: 12 },
  titulo: { fontSize: 26, fontWeight: '800', color: cores.texto },
  suave: { fontSize: 13, color: cores.textoSuave, marginTop: 2 },
  texto: { fontSize: 15, color: cores.texto, marginTop: 4, lineHeight: 21 },
  ocultada: { marginTop: 12, backgroundColor: cores.fundoErro, borderRadius: 14, padding: 14 },
  tituloOcultada: { fontSize: 15, fontWeight: '800', color: cores.erro },
  cartoes: { flexDirection: 'row', gap: 10, marginTop: 14 },
  cartao: { flex: 1, backgroundColor: '#F7F9FC', borderRadius: 14, padding: 14 },
  valor: { fontSize: 26, fontWeight: '800', color: cores.texto },
  meta: { marginTop: 10, marginBottom: 12, fontSize: 14, fontWeight: '700', color: cores.texto },
  seccao: { marginTop: 22, marginBottom: 6, fontSize: 17, fontWeight: '800', color: cores.texto },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: cores.linha },
  mensagem: { marginTop: 16, color: cores.sucesso, fontSize: 14, textAlign: 'center' },
  mensagemErro: { color: cores.erro },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 24, marginTop: 14 },
  acao: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  denuncia: { marginTop: 12 },
});
