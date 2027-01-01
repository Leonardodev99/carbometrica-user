import { useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Botao from '../components/Botao';
import CampoCodigo from '../components/CampoCodigo';
import CampoTexto from '../components/CampoTexto';
import Confirmacao from '../components/Confirmacao';
import Pagina from '../components/Pagina';
import { cores } from '../theme/cores';
import { dataCurta } from '../utils/formato';

/** Estado de um bloco do ecrã: uma ação de cada vez, com a sua mensagem */
function useAcao() {
  const [mensagem, setMensagem] = useState(null);
  const [aOcupar, setAOcupar] = useState(false);
  const emCurso = useRef(false);
  async function fazer(acao, sucesso) {
    if (emCurso.current) return false;
    emCurso.current = true;
    setAOcupar(true);
    setMensagem(null);
    try {
      const r = await acao();
      if (sucesso && r !== false) {
        setMensagem({ texto: typeof sucesso === 'function' ? sucesso(r) : sucesso });
      }
      return true;
    } catch (e) {
      setMensagem({ texto: [e.message, ...(e.detalhes ?? [])].join('\n'), erro: true });
      return false;
    } finally {
      emCurso.current = false;
      setAOcupar(false);
    }
  }
  const erro = (texto) => setMensagem({ texto, erro: true });
  return { mensagem, setMensagem, erro, aOcupar, fazer };
}

const Mensagem = ({ m }) =>
  m ? (
    <Text style={[estilos.mensagem, m.erro ? estilos.mensagemErro : estilos.mensagemSucesso]} accessibilityRole="alert">
      {m.texto}
    </Text>
  ) : null;

function Acao({ texto, perigo, onPress }) {
  return (
    <Pressable onPress={onPress} style={estilos.acao} accessibilityRole="button">
      <Text style={[estilos.ligacao, perigo && { color: cores.erro }]}>{texto}</Text>
    </Pressable>
  );
}

const Seccao = ({ titulo, children }) => (
  <View style={estilos.bloco}>
    <Text style={estilos.seccao} accessibilityRole="header">
      {titulo}
    </Text>
    {children}
  </View>
);

export default function EcraConta({ utilizador, sessoes, erro, acoes, onVoltar }) {
  return (
    <Pagina titulo="A minha conta" onVoltar={onVoltar}>
      {erro && <Text style={[estilos.mensagem, estilos.mensagemErro]}>{erro}</Text>}
      <Foto utilizador={utilizador} acoes={acoes} />
      <Nome utilizador={utilizador} acoes={acoes} />
      <Email utilizador={utilizador} acoes={acoes} />
      <Senha acoes={acoes} />
      <Aparelhos sessoes={sessoes} acoes={acoes} />
      <Saidas acoes={acoes} />
    </Pagina>
  );
}

function Foto({ utilizador, acoes }) {
  const { mensagem, aOcupar, fazer } = useAcao();
  return (
    <View style={estilos.foto}>
      {utilizador.foto_url ? (
        <Image source={{ uri: utilizador.foto_url }} style={estilos.avatar} accessibilityLabel="A tua foto" />
      ) : (
        <View style={[estilos.avatar, estilos.semFoto]}>
          <Text style={estilos.inicial}>{utilizador.nome.charAt(0).toUpperCase()}</Text>
        </View>
      )}
      {aOcupar ? (
        <Text style={estilos.suave}>Aguarda…</Text>
      ) : (
        <View style={estilos.linha}>
          <Acao
            texto={utilizador.foto_url ? 'Mudar foto' : 'Adicionar foto'}
            onPress={() => fazer(acoes.escolherFoto, 'Foto guardada.')}
          />
          {utilizador.foto_url && (
            <Acao texto="Remover" perigo onPress={() => fazer(acoes.apagarFoto, 'Foto removida.')} />
          )}
        </View>
      )}
      <Mensagem m={mensagem} />
    </View>
  );
}

function Nome({ utilizador, acoes }) {
  const [nome, setNome] = useState(utilizador.nome);
  const { mensagem, setMensagem, erro, aOcupar, fazer } = useAcao();
  function guardar() {
    if (!nome.trim()) return erro('Indica o teu nome.');
    fazer(() => acoes.mudarNome(nome.trim()), 'Nome guardado.');
  }
  return (
    <Seccao titulo="Nome">
      <CampoTexto
        rotulo="O teu nome"
        value={nome}
        onChangeText={(t) => {
          setNome(t);
          setMensagem(null);
        }}
      />
      <Mensagem m={mensagem} />
      {nome.trim() !== utilizador.nome && <Botao titulo="Guardar nome" aCarregar={aOcupar} onPress={guardar} />}
    </Seccao>
  );
}

function Email({ utilizador, acoes }) {
  const [novo, setNovo] = useState('');
  const [pendente, setPendente] = useState(null);
  const [codigo, setCodigo] = useState('');
  const { mensagem, setMensagem, erro, aOcupar, fazer } = useAcao();

  function pedir() {
    const email = novo.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) return erro('Escreve um email válido.');
    if (email === utilizador.email) return erro('Esse já é o teu email.');
    fazer(async () => {
      await acoes.pedirEmail(email);
      setPendente(email);
      setCodigo('');
    });
  }

  async function confirmar() {
    if (codigo.length !== 6) return erro('O código tem 6 dígitos.');
    const feito = await fazer(() => acoes.confirmarEmail(codigo), 'Email alterado.');
    if (feito) {
      setPendente(null);
      setNovo('');
    }
  }

  return (
    <Seccao titulo="Email">
      <Text style={estilos.atual}>{utilizador.email}</Text>
      {pendente ? (
        <>
          <Text style={[estilos.suave, estilos.nota]}>
            Enviámos um código para {pendente}. Até o confirmares, continuas a entrar com o email atual.
          </Text>
          <CampoCodigo value={codigo} onChangeText={(t) => setCodigo(t.replace(/\D/g, '').slice(0, 6))} />
          <Mensagem m={mensagem} />
          <Botao titulo="Confirmar novo email" aCarregar={aOcupar} onPress={confirmar} />
          <Acao
            texto="Desistir"
            onPress={() => {
              setPendente(null);
              setMensagem(null);
            }}
          />
        </>
      ) : (
        <>
          <CampoTexto
            rotulo="Novo email"
            value={novo}
            onChangeText={(t) => {
              setNovo(t);
              setMensagem(null);
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Mensagem m={mensagem} />
          <Botao titulo="Enviar código" aCarregar={aOcupar} onPress={pedir} />
        </>
      )}
    </Seccao>
  );
}

function Senha({ acoes }) {
  const [aberto, setAberto] = useState(false);
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [repetida, setRepetida] = useState('');
  const { mensagem, setMensagem, erro, aOcupar, fazer } = useAcao();

  async function guardar() {
    if (!atual) return erro('Indica a senha atual.');
    if (nova.length < 8 || nova.length > 72) return erro('A nova senha deve ter entre 8 e 72 caracteres.');
    if (nova !== repetida) return erro('As senhas não coincidem.');
    const feito = await fazer(
      () => acoes.mudarSenha(atual, nova),
      'Senha alterada. As sessões nos outros aparelhos terminaram.'
    );
    if (feito) {
      setAtual('');
      setNova('');
      setRepetida('');
      setAberto(false);
    }
  }

  const campo = (rotulo, valor, mudar) => (
    <CampoTexto
      rotulo={rotulo}
      value={valor}
      onChangeText={(t) => {
        mudar(t);
        setMensagem(null);
      }}
      senha
      autoCapitalize="none"
    />
  );

  return (
    <Seccao titulo="Senha">
      {aberto ? (
        <>
          {campo('Senha atual', atual, setAtual)}
          {campo('Nova senha', nova, setNova)}
          {campo('Repetir a nova senha', repetida, setRepetida)}
          <Mensagem m={mensagem} />
          <Botao titulo="Guardar nova senha" aCarregar={aOcupar} onPress={guardar} />
          <Acao texto="Cancelar" onPress={() => setAberto(false)} />
        </>
      ) : (
        <>
          <Mensagem m={mensagem} />
          <Acao
            texto="Mudar a senha"
            onPress={() => {
              setMensagem(null);
              setAberto(true);
            }}
          />
        </>
      )}
    </Seccao>
  );
}

function nomeDoAparelho(agente = '') {
  if (/android/i.test(agente)) return 'Android';
  if (/iphone|ipad|ios/i.test(agente)) return 'iPhone ou iPad';
  if (/windows/i.test(agente)) return 'Computador Windows';
  if (/mac os/i.test(agente)) return 'Mac';
  return agente || 'Aparelho desconhecido';
}

function Aparelhos({ sessoes, acoes }) {
  const { mensagem, aOcupar, fazer } = useAcao();
  const [confirmar, setConfirmar] = useState(null); // id da sessão ou 'outras'
  const outras = sessoes.filter((s) => !s.atual);
  const ordenadas = [...sessoes].sort((a, b) => b.atual - a.atual);

  const terminar = async (acao, sucesso) => {
    await fazer(acao, sucesso);
    setConfirmar(null);
  };

  return (
    <Seccao titulo="Aparelhos com sessão">
      {ordenadas.map((s) => (
        <View key={s.id} style={estilos.cartao}>
          <Text style={estilos.nome}>
            {s.atual ? 'Este aparelho' : nomeDoAparelho(s.user_agent)}
          </Text>
          <Text style={estilos.suave}>
            Entrou a {dataCurta(s.entrou_em)} · usado a {dataCurta(s.ultima_renovacao_em)}
          </Text>
          {!s.atual &&
            (confirmar === s.id ? (
              <Confirmacao
                perigo
                pergunta="Terminar a sessão neste aparelho?"
                confirmar="Sim, terminar"
                aOcupar={aOcupar}
                onConfirmar={() => terminar(() => acoes.terminarSessao(s.id), 'Sessão terminada.')}
                onCancelar={() => setConfirmar(null)}
              />
            ) : (
              <Acao texto="Terminar sessão" perigo onPress={() => setConfirmar(s.id)} />
            ))}
        </View>
      ))}
      <Mensagem m={mensagem} />
      {outras.length > 0 &&
        (confirmar === 'outras' ? (
          <Confirmacao
            perigo
            pergunta="Terminar a sessão em todos os outros aparelhos?"
            confirmar="Sim, terminar"
            aOcupar={aOcupar}
            onConfirmar={() => terminar(acoes.terminarOutras, (r) => `Sessões terminadas: ${r.terminadas}.`)}
            onCancelar={() => setConfirmar(null)}
          />
        ) : (
          <Acao texto="Terminar as outras sessões" perigo onPress={() => setConfirmar('outras')} />
        ))}
    </Seccao>
  );
}

function Saidas({ acoes }) {
  const { mensagem, aOcupar, fazer } = useAcao();
  const [passo, setPasso] = useState(null); // 'todos' | 'apagar'
  const [palavra, setPalavra] = useState('');

  return (
    <Seccao titulo="Sair">
      <Acao texto="Sair deste aparelho" onPress={() => fazer(acoes.sair)} />
      {passo === 'todos' ? (
        <Confirmacao
          pergunta="Sair da conta em todos os aparelhos, incluindo este?"
          confirmar="Sair de todos"
          aOcupar={aOcupar}
          onConfirmar={() => fazer(acoes.sairDeTodos)}
          onCancelar={() => setPasso(null)}
        />
      ) : (
        <Acao texto="Sair de todos os aparelhos" onPress={() => setPasso('todos')} />
      )}
      <Mensagem m={mensagem} />

      {passo === 'apagar' ? (
        <View style={estilos.apagar}>
          <Text style={estilos.aviso}>
            Apagar a conta elimina para sempre as tuas receitas, consumos, perfil de saúde, vínculos e sessões. Não é
            possível recuperar.
          </Text>
          <CampoTexto
            rotulo="Escreve APAGAR para confirmar"
            value={palavra}
            onChangeText={setPalavra}
            autoCapitalize="characters"
            autoCorrect={false}
          />
          {palavra.trim().toUpperCase() === 'APAGAR' && (
            <Pressable
              onPress={() => fazer(acoes.apagarConta)}
              disabled={aOcupar}
              style={estilos.botaoApagar}
              accessibilityRole="button"
            >
              <Text style={estilos.textoApagar}>{aOcupar ? 'Aguarda…' : 'Apagar a minha conta'}</Text>
            </Pressable>
          )}
          <Acao
            texto="Cancelar"
            onPress={() => {
              setPasso(null);
              setPalavra('');
            }}
          />
        </View>
      ) : (
        <Acao texto="Apagar a conta" perigo onPress={() => setPasso('apagar')} />
      )}
    </Seccao>
  );
}

const estilos = StyleSheet.create({
  foto: { alignItems: 'center' },
  avatar: { width: 96, height: 96, borderRadius: 48 },
  semFoto: { backgroundColor: '#EEF4FC', alignItems: 'center', justifyContent: 'center' },
  inicial: { fontSize: 38, fontWeight: '800', color: cores.azul },
  linha: { flexDirection: 'row', gap: 24 },
  bloco: { marginTop: 18, paddingTop: 16, borderTopWidth: 1, borderTopColor: cores.linha },
  seccao: { marginBottom: 10, fontSize: 17, fontWeight: '800', color: cores.texto },
  atual: { fontSize: 15, color: cores.texto, marginBottom: 12 },
  suave: { fontSize: 13, color: cores.textoSuave, marginTop: 2 },
  nota: { marginBottom: 12, lineHeight: 19 },
  cartao: { borderWidth: 1, borderColor: cores.linha, borderRadius: 14, padding: 14, marginBottom: 10 },
  nome: { fontSize: 16, fontWeight: '700', color: cores.texto },
  acao: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 15 },
  mensagem: { borderRadius: 12, padding: 12, marginBottom: 12, fontSize: 14, overflow: 'hidden' },
  mensagemErro: { backgroundColor: cores.fundoErro, color: cores.erro },
  mensagemSucesso: { backgroundColor: cores.fundoSucesso, color: cores.sucesso },
  apagar: { marginTop: 8, padding: 14, borderRadius: 14, borderWidth: 1.5, borderColor: cores.erro },
  aviso: { color: cores.erro, fontSize: 14, lineHeight: 20, marginBottom: 12 },
  botaoApagar: { minHeight: 52, borderRadius: 12, backgroundColor: cores.erro, alignItems: 'center', justifyContent: 'center' },
  textoApagar: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});
