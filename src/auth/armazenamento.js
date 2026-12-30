// O refresh token vai para o armazenamento seguro do telemóvel (secção 2.3).
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const CHAVE = 'carbometrica.refresh_token';
// Na web (só para pré-visualizar) não há armazenamento seguro: fica em memória.
const naWeb = Platform.OS === 'web';
let memoria = null;

export const lerRefreshToken = async () => (naWeb ? memoria : SecureStore.getItemAsync(CHAVE));

export const guardarRefreshToken = async (token) => {
  if (naWeb) memoria = token;
  else await SecureStore.setItemAsync(CHAVE, token);
};

export const apagarRefreshToken = async () => {
  if (naWeb) memoria = null;
  else await SecureStore.deleteItemAsync(CHAVE);
};
