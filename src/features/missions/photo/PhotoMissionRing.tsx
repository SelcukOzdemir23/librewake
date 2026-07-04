import { useState, useRef, useCallback, useEffect } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { colors, spacing, rounded } from '@/src/shared/theme/tokens';
import { Text, Button } from '@/src/shared/components';
import { compareImageFiles } from '@/src/shared/utils';
import type { MissionRingProps } from '@/src/features/missions/engine';

const SIMILARITY_THRESHOLD = 0.7;

type Phase = 'ready' | 'checking' | 'comparing' | 'success' | 'retry';

export default function PhotoMissionRing({ config, onComplete }: MissionRingProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [phase, setPhase] = useState<Phase>('ready');
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [similarity, setSimilarity] = useState(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleCapture = useCallback(async () => {
    if (!cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({
        base64: false,
        quality: 0.8,
      });
      if (photo?.uri) {
        setCapturedUri(photo.uri);
        setPhase('comparing');

        // Gerçek algısal hash karşılaştırması
        if (config.referenceUri) {
          const score = await compareImageFiles(
            String(config.referenceUri),
            photo.uri,
          );
          if (!mountedRef.current) return;
          setSimilarity(score);

          if (score >= SIMILARITY_THRESHOLD) {
            setPhase('success');
          } else {
            setPhase('retry');
          }
        } else {
          // Referans yoksa direkt başarılı
          setPhase('success');
        }
      }
    } catch {
      if (mountedRef.current) setPhase('retry');
    }
  }, [config.referenceUri]);

  const handleRetry = useCallback(() => {
    setPhase('ready');
    setCapturedUri(null);
    setSimilarity(0);
  }, []);

  /* ── Success → Auto-complete ───────────────────────── */
  useEffect(() => {
    if (phase === 'success') {
      const timer = setTimeout(() => {
        if (mountedRef.current) onComplete();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [phase, onComplete]);

  if (phase === 'success') {
    return (
      <View style={styles.container}>
        <View style={styles.centerContent}>
          <Text variant="h1" color="success" style={{ marginBottom: spacing.md, textAlign: 'center' }}>
            Fotoğraf Eşleşti ✓
          </Text>
          {similarity > 0 && (
            <Text variant="bodySm" color="textSecondary" style={{ marginBottom: spacing.md }}>
              Benzerlik: %{Math.round(similarity * 100)}
            </Text>
          )}
          {capturedUri && (
            <Image source={{ uri: capturedUri }} style={styles.thumbnail} />
          )}
        </View>
      </View>
    );
  }

  /* ── Retry ekranı ──────────────────────────────────── */
  if (phase === 'retry') {
    return (
      <View style={styles.container}>
        <View style={styles.centerContent}>
          <Text variant="h1" color="danger" style={{ marginBottom: spacing.sm, textAlign: 'center' }}>
            Eşleşme Başarısız
          </Text>
          <Text variant="bodySm" color="textSecondary" style={{ marginBottom: spacing.sm, textAlign: 'center' }}>
            Fotoğraf referans ile eşleşmedi (benzerlik: %{Math.round(similarity * 100)}).
          </Text>
          <Text variant="bodySm" color="textSecondary" style={{ marginBottom: spacing.xl, textAlign: 'center' }}>
            %{Math.round(SIMILARITY_THRESHOLD * 100)}+ benzerlik gerekli, tekrar dene.
          </Text>
          <Button
            title="Tekrar Dene"
            variant="outline"
            style={{ borderColor: colors.danger }}
            onPress={handleRetry}
          />
        </View>
      </View>
    );
  }

  /* ── Comparing (hash hesaplanıyor) ─────────────────── */
  if (phase === 'comparing') {
    return (
      <View style={styles.container}>
        <View style={styles.centerContent}>
          <Text variant="h1" color="accent" style={{ marginBottom: spacing.md, textAlign: 'center' }}>
            Fotoğraf Karşılaştırılıyor...
          </Text>
          {capturedUri && (
            <Image source={{ uri: capturedUri }} style={styles.thumbnail} />
          )}
        </View>
      </View>
    );
  }

  /* ── Kamera izni yok ───────────────────────────────── */
  if (!permission?.granted) {
    return (
      <View style={styles.container}>
        <View style={styles.centerContent}>
          <Text variant="h1" color="textPrimary" style={{ marginBottom: spacing.md, textAlign: 'center' }}>
            Kamera İzni Gerekli
          </Text>
          <Button title="İzin Ver" variant="cta" onPress={requestPermission} />
        </View>
      </View>
    );
  }

  /* ── Ready: Kamera görüntüsü ───────────────────────── */
  return (
    <View style={styles.cameraWrapper}>
      {/* CameraView children'sız kullanılıyor, overlay'ler ayrı absolute View'ler */}
      <CameraView
        ref={cameraRef}
        style={styles.cameraFill}
        facing="back"
        mode="picture"
      />

      {config.referenceUri ? (
        <View style={styles.referenceOverlay}>
          <Image
            source={{ uri: String(config.referenceUri) }}
            style={styles.referenceThumb}
          />
        </View>
      ) : null}

      <View style={styles.capturePanel}>
        <Text variant="labelCaps" color="textMuted" style={{ marginBottom: spacing.xs }}>
          HEDEFLE EŞLEŞTİR
        </Text>
        <Text variant="bodySm" color="textSecondary" style={{ marginBottom: spacing.md }}>
          %70+ benzerlik gerekli
        </Text>
        <Button title="Fotoğraf Çek" variant="cta" onPress={handleCapture} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  cameraWrapper: {
    flex: 1,
    backgroundColor: colors.ink,
    position: 'relative',
  },
  cameraFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  referenceOverlay: {
    position: 'absolute',
    top: 60,
    right: 16,
  },
  referenceThumb: {
    width: 64,
    height: 64,
    borderRadius: rounded.sm,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  capturePanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surfaceElevated,
    borderTopLeftRadius: rounded.lg,
    borderTopRightRadius: rounded.lg,
    padding: spacing.lg,
    alignItems: 'center',
    paddingBottom: 60,
  },
  thumbnail: {
    width: 120,
    height: 120,
    borderRadius: rounded.md,
  },
});
