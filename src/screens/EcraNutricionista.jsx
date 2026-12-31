import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Botao from '../components/Botao';
import CampoTexto from '../components/CampoTexto';
import Confirmacao from '../components/Confirmacao';
import Pagina from '../components/Pagina';
import { cores } from '../theme/cores';
import { dataCurta } from '../utils/formato';

const PARTILHA =
  'o teu perfil de saúde, as metas e todos os teus registos de consumo (sem os poder alterar), e pode definir as tuas metas. Não vê as tuas receitas privadas.';

export default function EcraNutricionista({
  vinculos,
  erro,
  haMais,
  onMais,
  onConvidar,
  onAceitar,
  onRemover,
  onHistorico,
  onVoltar,
}) {
  const [email, setEmail] = useState('');
  const [confirmar, setConfirmar] = useState(null); // { tipo, id }
  const [mensagem, setMensagem] = useState(null); // { texto, erro }
  const [aOcupar, setAOcupar] = useState(false);
  const emCurso = useRef(false);

  async function fazer(acao, sucesso) {
    if (emCurso.current) return;
    emCurso.current = true;
    setAOcupar(true);
    setMensagem(null);
    try {
      const resposta = await acao();
      setMensagem({ texto: typeof sucesso === 'function' ? sucesso(resposta) : sucesso });
    } catch (e) {
      setMensagem({ texto: e.message, erro: true });
    } finally {
      emCurso.current = false;
      setAOcupar(false);
      setConfirmar(null);
    }
  }

  function pedir(tipo, id) {
    setMensagem(null);
    setConfirmar({ tipo, id });
  }

  function convite() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      return setMensagem({ texto: 'Escreve um email válido.', erro: true });
    }
    pedir('convidar');
  }

  const confirmacao = (tipo, id, props) =>
    confirmar?.tipo === tipo && confirmar.id === id ? (
      <Confirmacao {...props} aOcupar={aOcupar} onCancelar={() => setConfirmar(null)} />
    ) : null;

  const ativos = vinculos.filter((v) => v.status === 'ativo');
  const recebidos = vinculos.filter((v) => v.pode_aceitar);
  const enviados = vinculos.filter((v) => v.status === 'pendente' && v.enviado_por_mim);

  return (
    <Pagina titulo="O meu nutricionista" onVoltar={onVoltar}>
      {erro && <Text style={estilos.erro}>{erro}</Text>}
      {mensagem && (
        <View style={[estilos.mensagem, mensagem.erro && estilos.mensagemErro]} accessibilityRole="alert">
          <Text style={{ color: mensagem.erro ? cores.erro : cores.sucesso }}>{mensagem.texto}</Text>
        </View>
      )}

      {recebidos.length > 0 && <Text style={estilos.seccao}>Convites recebidos</Text>}
      {recebidos.map((v) => (
        <Cartao key={v.id} v={v} quando={`Convidou-te a ${data(v.criado_em)}`}>
          {!confirmar || confirmar.id !== v.id ? (
            <View style={estilos.acoes}>
              <Acao texto="Aceitar" onPress={() => pedir('aceitar', v.id)} />
              <Acao texto="Recusar" perigo onPress={() => pedir('recusar', v.id)} />
            </View>
          ) : null}
          {confirmacao('aceitar', v.id, {
            pergunta: `Se aceitares, ${v.outro.nome} passa a ver ${PARTILHA}`,
            confirmar: 'Aceitar e partilhar',
            onConfirmar: () => fazer(() => onAceitar(v.id), `Agora estás vinculado a ${v.outro.nome}.`),
          })}
          {confirmacao('recusar', v.id, {
            perigo: true,
            pergunta: `Recusar o convite de ${v.outro.nome}?`,
            confirmar: 'Sim, recusar',
            onConfirmar: () => fazer(() => onRemover(v.id), 'Convite recusado.'),
          })}
        </Cartao>
      ))}

      <Text style={estilos.seccao}>Vinculados</Text>
      {ativos.length === 0 && <Text style={estilos.suave}>Ainda não tens um nutricionista vinculado.</Text>}
      {ativos.map((v) => (
        <Cartao key={v.id} v={v} quando={`Vinculado desde ${data(v.aceito_em)}`}>
          {confirmacao('terminar', v.id, {
            perigo: true,
            pergunta: `${v.outro.nome} deixa de imediato de ver o teu perfil de saúde, as metas e os teus consumos, e já não pode definir as tuas metas.`,
            confirmar: 'Terminar vínculo',
            onConfirmar: () => fazer(() => onRemover(v.id), 'Vínculo terminado.'),
          }) ?? <Acao texto="Terminar vínculo" perigo onPress={() => pedir('terminar', v.id)} />}
        </Cartao>
      ))}

      {enviados.length > 0 && <Text style={estilos.seccao}>Convites enviados</Text>}
      {enviados.map((v) => (
        <Cartao key={v.id} v={v} quando={`À espera de resposta desde ${data(v.criado_em)}`}>
          {confirmacao('cancelar', v.id, {
            perigo: true,
            pergunta: `Cancelar o convite a ${v.outro.nome}?`,
            confirmar: 'Sim, cancelar o convite',
            onConfirmar: () => fazer(() => onRemover(v.id), 'Convite cancelado.'),
          }) ?? <Acao texto="Cancelar convite" perigo onPress={() => pedir('cancelar', v.id)} />}
        </Cartao>
      ))}

      {haMais && <Acao texto="Carregar mais" onPress={onMais} />}

      <Text style={estilos.seccao}>Convidar um nutricionista</Text>
      <Text style={[estilos.suave, estilos.nota]}>Quando o vínculo ficar ativo, o nutricionista passa a ver {PARTILHA}</Text>
      <CampoTexto
        rotulo="Email do nutricionista"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          setMensagem(null);
          setConfirmar(null);
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
      {confirmacao('convidar', undefined, {
        pergunta: `Enviar o convite para ${email.trim()}?`,
        confirmar: 'Enviar convite',
        onConfirmar: () =>
          fazer(
            async () => {
              const v = await onConvidar(email.trim());
              setEmail('');
              return v;
            },
            (v) =>
              v.status === 'ativo'
                ? `${v.outro.nome} já te tinha convidado: o vínculo está ativo.`
                : 'Convite enviado.'
          ),
      }) ?? <Botao titulo="Convidar" onPress={convite} />}

      <Acao texto="Ver histórico de vínculos" onPress={onHistorico} />
    </Pagina>
  );
}

const data = dataCurta;

function Cartao({ v, quando, children }) {
  return (
    <View style={estilos.cartao}>
      <Text style={estilos.nome}>{v.outro.nome}</Text>
      <Text style={estilos.suave}>{v.outro.email}</Text>
      <Text style={estilos.suave}>{quando}</Text>
      {children}
    </View>
  );
}

function Acao({ texto, perigo, onPress }) {
  return (
    <Pressable onPress={onPress} style={estilos.acao} accessibilityRole="button">
      <Text style={[estilos.ligacao, perigo && { color: cores.erro }]}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  seccao: { marginTop: 20, marginBottom: 8, fontSize: 17, fontWeight: '800', color: cores.texto },
  cartao: { borderWidth: 1, borderColor: cores.linha, borderRadius: 14, padding: 14, marginBottom: 10 },
  nome: { fontSize: 16, fontWeight: '700', color: cores.texto },
  suave: { fontSize: 13, color: cores.textoSuave, marginTop: 2 },
  nota: { marginBottom: 12, lineHeight: 19 },
  acoes: { flexDirection: 'row', gap: 24 },
  acao: { minHeight: 44, marginTop: 4, justifyContent: 'center', alignSelf: 'flex-start' },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 15 },
  erro: { color: cores.erro, fontSize: 14 },
  mensagem: { backgroundColor: cores.fundoSucesso, borderRadius: 12, padding: 14 },
  mensagemErro: { backgroundColor: cores.fundoErro },
});
