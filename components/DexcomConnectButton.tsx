import React from 'react';
import { Button, Alert } from 'react-native';
import { DexcomService } from '../services/DexcomService';

interface DexcomConnectButtonProps {
  onConnected: (accessToken: string) => void;
}

export default function DexcomConnectButton({ onConnected }: DexcomConnectButtonProps) {
  const [request, _response, promptAsync] = DexcomService.createAuthRequest();

  const handleConnect = async () => {
    try {
      if (!request) {
        Alert.alert('Please wait', 'Dexcom auth is initializing. Try again in a moment.');
        return;
      }

      const result = await promptAsync({ preferEphemeralSession: true } as any);

      if ((result as any)?.type === 'success' && (result as any)?.params?.code) {
        const codeVerifier = (request as any)?.codeVerifier || (request as any)?._codeVerifier;
        const tokenResponse = await DexcomService.exchangeCodeForToken((result as any).params.code, codeVerifier);
        const accessToken = tokenResponse.access_token;

        onConnected(accessToken);
        Alert.alert('Success', 'Dexcom connected successfully!');
      } else {
        Alert.alert('Cancelled', 'Dexcom connection was cancelled.');
      }
    } catch (error) {
      console.error('Dexcom connection error:', error);
      Alert.alert('Error', 'Failed to connect to Dexcom. Please try again.');
    }
  };

  return (
    <Button title="Connect Dexcom" onPress={handleConnect} />
  );
}
