import { useState, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as FileSystem from 'expo-file-system';
import { colors, spacing, rounded } from '@/src/shared/theme/tokens';
import { Text, Button } from '@/src/shared/components';
import type { MissionSettingsProps } from '@/src/features/missions/engine';

export default function PhotoMissionSettings({ config, onConfigChange }: MissionSettingsProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [captured, setCaptured] = useState(!!config.referenceUri);

  const handleCapture = async () => {
    if (!cameraRef.current) return;
    const photo = await cameraRef.current.takePictureAsync({
      base64: false,
      quality: 0.8,
    });
    if (photo?.uri) {
      // @ts-ignore - expo-file-system documentDirectory runtime'da çalışıyor
      const docDir = FileSystem.documentDirectory ?? '';
      const dest = `${docDir}mission_photo_${Date.now()}.jpg`;
      await FileSystem.moveAsync({ from: photo.uri, to: dest });
      onConfigChange({ ...config, referenceUri: dest });
      setCaptured(true);
    }
  };

  if (!permission?.granted) {
    return (
      <View style={styles.container}>
        <Text variant="bodySm" color="textSecondary">Kamera izni gerekiyor.</Text>
        <Button title="İzin Ver" variant="cta" style={{ marginTop: spacing.sm }} onPress={requestPermission} />
      </View>
    );
  }

  if (captured) {
    return (
      <View style={styles.container}>
        <Text variant="bodySm" color="success">✓ Referans fotoğraf çekildi</Text>
        <Button title="Tekrar Çek" variant="ghost" style={{ marginTop: spacing.sm }} onPress={() => {
          setCaptured(false);
          onConfigChange({ ...config, referenceUri: undefined });
        }} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text variant="bodySm" color="textSecondary" style={{ marginBottom: spacing.sm }}>
        Alarm çaldığında çekmek üzere referans fotoğraf çek:
      </Text>
      <CameraView
        ref={cameraRef}
        style={styles.cameraPreview}
        facing="back"
        mode="picture"
      />
      <Button title="Fotoğraf Çek" variant="cta" style={{ marginTop: spacing.sm }} onPress={handleCapture} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.sm,
  },
  cameraPreview: {
    width: '100%',
    height: 200,
    borderRadius: rounded.md,
    overflow: 'hidden',
  },
});
