import { StyleSheet } from 'react-native';
import { cores } from '../../theme/cores';

export default StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: cores.linha,
  },
  escolhido: { borderColor: cores.azul, backgroundColor: '#EEF4FC' },
  flex: { flex: 1 },
  nome: { fontSize: 15, fontWeight: '700', color: cores.texto },
  suave: { fontSize: 13, color: cores.textoSuave, marginTop: 2 },
  erro: { color: cores.erro, fontSize: 13, marginBottom: 8 },
  ligacao: { color: cores.azul, fontWeight: '700', fontSize: 14, paddingVertical: 12 },
});
