import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Botao from '../components/Botao';
import CampoTexto from '../components/CampoTexto';
import Opcoes from '../components/Opcoes';
import Pagina from '../components/Pagina';
import { cores } from '../theme/cores';
import { gramas, lerNumero } from '../utils/formato';
import { ESTADOS } from '../utils/ingredientes';

// [campo, rótulo, máximo, obrigatório]
const NUMEROS = [
  ['carbo_100g', 'Carboidratos por 100 g', 100, true],
  ['fibra_100g', 'Fibra por 100 g (opcional)', 100, false],
  ['indice_glicemico', 'Índice glicémico (opcional)', Infinity, false],
];

/** Um pedido de cada vez, com a mensagem de erro da API */
function useEnvio() {
  const [erro, setErro] = useState(null);
  const [aOcupar, setAOcupar] = useState(false);
  const emCurso = useRef(false);
  async function enviar(acao) {
    if (emCurso.current) return false;
    emCurso.current = true;
    setAOcupar(true);
    setErro(null);
    try {
      await acao();
      return true;
    } catch (e) {
      setErro(e.message);
      return false;
    } finally {
      emCurso.current = false;
      setAOcupar(false);
    }
  }
  return { erro, setErro, aOcupar, enviar };
}

const Erro = ({ texto }) =>
  texto ? (
    <Text style={estilos.erro} accessibilityRole="alert">
      {texto}
    </Text>
  ) : null;

export default function EcraPropor({ ingrediente, categorias, fontes, onGuardar, onSinonimo, onMedida, onVoltar }) {
  const [nome, setNome] = useState(ingrediente?.nome_principal ?? '');
  const [categoria, setCategoria] = useState(ingrediente?.categoria_id ?? null);
  const [estado, setEstado] = useState(ingrediente?.estado ?? 'cru');
  const [angola, setAngola] = useState(ingrediente?.origem_angola ? 'sim' : 'nao');
  const [fonte, setFonte] = useState(ingrediente?.fonte_dados_id ?? '');
  const [numeros, setNumeros] = useState(() =>
    Object.fromEntries(NUMEROS.map(([c]) => [c, ingrediente?.[c] == null ? '' : gramas(ingrediente[c])]))
  );
  const [guardado, setGuardado] = useState(false);
  const { erro, setErro, aOcupar, enviar } = useEnvio();

  async function guardar() {
    setGuardado(false);
    if (!nome.trim()) return setErro('Indica o nome.');
    if (!categoria) return setErro('Escolhe a categoria.');
    const campos = {
      nome_principal: nome.trim(),
      categoria_id: categoria,
      estado,
      origem_angola: angola === 'sim',
      fonte_dados_id: fonte || null,
    };
    for (const [campo, rotulo, max, obrigatorio] of NUMEROS) {
      const texto = numeros[campo].trim();
      if (!texto) {
        if (obrigatorio) return setErro('Indica os carboidratos por 100 g.');
        // o contrato não diz como apagar um valor já guardado
        if (ingrediente?.[campo] != null) return setErro(`Para já, não é possível esvaziar "${rotulo}".`);
        continue;
      }
      const n = lerNumero(texto);
      if (n === null || n > max) {
        return setErro(`${rotulo}: escreve um número${max === 100 ? ' entre 0 e 100' : ''}.`);
      }
      campos[campo] = n;
    }
    if (await enviar(() => onGuardar(campos))) setGuardado(true);
  }

  return (
    <Pagina titulo={ingrediente ? 'Editar ingrediente' : 'Propor ingrediente'} onVoltar={onVoltar}>
      <Text style={estilos.suave}>
        Um nutricionista ou administrador vai analisar a proposta antes de ela ficar visível a todos.
      </Text>
      <CampoTexto rotulo="Nome" value={nome} onChangeText={setNome} />
      <Text style={estilos.rotulo}>Categoria</Text>
      <Opcoes opcoes={categorias.map((c) => [c.id, c.nome])} valor={categoria} onMudar={setCategoria} />
      <Text style={estilos.rotulo}>Estado</Text>
      <Opcoes opcoes={ESTADOS} valor={estado} onMudar={setEstado} />
      {NUMEROS.map(([campo, rotulo]) => (
        <CampoTexto
          key={campo}
          rotulo={rotulo}
          value={numeros[campo]}
          onChangeText={(t) => setNumeros((v) => ({ ...v, [campo]: t }))}
          keyboardType="decimal-pad"
        />
      ))}
      <Text style={estilos.rotulo}>É de origem angolana?</Text>
      <Opcoes opcoes={[['sim', 'Sim'], ['nao', 'Não']]} valor={angola} onMudar={setAngola} />
      <Text style={estilos.rotulo}>Fonte dos valores</Text>
      <Opcoes
        // sem forma documentada de retirar uma fonte já guardada
        opcoes={[...(ingrediente?.fonte_dados_id ? [] : [['', 'Sem fonte']]), ...fontes.map((f) => [f.id, f.nome])]}
        valor={fonte}
        onMudar={setFonte}
      />
      <Erro texto={erro} />
      {guardado && <Text style={estilos.sucesso}>Guardado.</Text>}
      <Botao titulo={ingrediente ? 'Guardar alterações' : 'Enviar proposta'} aCarregar={aOcupar} onPress={guardar} />

      {!ingrediente ? (
        <Text style={estilos.suave}>Depois de enviar, podes juntar medidas caseiras e outros nomes.</Text>
      ) : (
        <>
          <Acrescentar
            titulo="Medidas caseiras"
            existentes={ingrediente.medidas.map((m) => [m.id, `${m.descricao} = ${gramas(m.gramas_equivalentes)} g`])}
            campos={[
              ['descricao', 'Descrição da medida', { placeholder: 'Ex.: 1 colher de sopa' }],
              ['gramas_equivalentes', 'Gramas da medida', { keyboardType: 'decimal-pad' }],
            ]}
            botao="Adicionar medida"
            preparar={(v) => {
              const n = lerNumero(v.gramas_equivalentes);
              return v.descricao.trim() && n > 0 ? { descricao: v.descricao.trim(), gramas_equivalentes: n } : null;
            }}
            onAdicionar={onMedida}
          />
          <Acrescentar
            titulo="Outros nomes"
            existentes={ingrediente.sinonimos.map((s) => [s.id, `${s.nome} (${s.idioma})`])}
            campos={[
              ['nome', 'Outro nome'],
              ['idioma', 'Idioma', { placeholder: 'Ex.: kimbundu', autoCapitalize: 'none' }],
            ]}
            botao="Adicionar nome"
            preparar={(v) =>
              v.nome.trim() && v.idioma.trim() ? { nome: v.nome.trim(), idioma: v.idioma.trim() } : null
            }
            onAdicionar={onSinonimo}
          />
        </>
      )}
    </Pagina>
  );
}

function Acrescentar({ titulo, existentes, campos, botao, preparar, onAdicionar }) {
  const vazio = Object.fromEntries(campos.map(([c]) => [c, '']));
  const [valores, setValores] = useState(vazio);
  const { erro, setErro, aOcupar, enviar } = useEnvio();

  async function adicionar() {
    const dados = preparar(valores);
    if (!dados) return setErro('Preenche os dois campos.');
    if (await enviar(() => onAdicionar(dados))) setValores(vazio);
  }

  return (
    <View>
      <Text style={estilos.seccao}>{titulo}</Text>
      {existentes.map(([id, texto]) => (
        <Text key={id} style={estilos.existente}>
          {texto}
        </Text>
      ))}
      {campos.map(([campo, rotulo, props]) => (
        <CampoTexto
          key={campo}
          rotulo={rotulo}
          value={valores[campo]}
          onChangeText={(t) => setValores((v) => ({ ...v, [campo]: t }))}
          {...props}
        />
      ))}
      <Erro texto={erro} />
      <Botao titulo={botao} aCarregar={aOcupar} onPress={adicionar} />
    </View>
  );
}

const estilos = StyleSheet.create({
  suave: { fontSize: 13, color: cores.textoSuave, marginBottom: 14, marginTop: 8 },
  rotulo: { fontSize: 14, fontWeight: '600', color: cores.texto, marginBottom: 6 },
  seccao: { marginTop: 24, marginBottom: 8, fontSize: 17, fontWeight: '800', color: cores.texto },
  existente: { fontSize: 15, color: cores.texto, marginBottom: 6 },
  erro: { color: cores.erro, fontSize: 14, marginBottom: 10 },
  sucesso: { color: cores.sucesso, fontSize: 14, marginBottom: 10 },
});
