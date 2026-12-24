import React, { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Updates from 'expo-updates';
import * as Haptics from 'expo-haptics';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import * as Device from 'expo-device';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function Dashboard() {
  const [status, setStatus] = useState('Готов к работе');
  const [otaInfo, setOtaInfo] = useState('Проверка...');
  const [secureVal, setSecureVal] = useState<string | null>(null);

  useEffect(() => {
    setOtaInfo(
      Updates.isEmbeddedLaunch
        ? 'Embedded (базовая оболочка)'
        : `OTA ${Updates.updateId?.slice(0, 8) ?? 'active'}`
    );
    SecureStore.getItemAsync('shell_ping').then(setSecureVal).catch(() => {});
  }, []);

  const run = async (label: string, fn: () => Promise<void>) => {
    try {
      setStatus(`${label}...`);
      await fn();
    } catch (e: any) {
      setStatus(`Ошибка (${label}): ${e?.message ?? String(e)}`);
    }
  };

  const checkOta = () =>
    run('OTA проверка', async () => {
      const res = await Updates.checkForUpdateAsync();
      if (!res.isAvailable) {
        setStatus('Обновлений нет (актуальная версия)');
        return;
      }
      setStatus('Качаю обновление...');
      await Updates.fetchUpdateAsync();
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStatus('Обновление скачано! Перезапускаю...');
      await Updates.reloadAsync();
    });

  const testHaptic = () =>
    run('Haptics', async () => {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      setStatus('Вибрация отправлена');
    });

  const testFaceId = () =>
    run('Face ID', async () => {
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Проверка биометрии Expo Shell',
      });
      setStatus(res.success ? 'Face ID: успех' : `Face ID: ${res.error}`);
    });

  const testNotification = () =>
    run('Уведомление', async () => {
      const { status: perm } = await Notifications.requestPermissionsAsync();
      if (perm !== 'granted') {
        setStatus(`Нет прав на уведомления: ${perm}`);
        return;
      }
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Expo Shell',
          body: 'Локальные уведомления работают без APNs!',
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2 },
      });
      setStatus('Уведомление придёт через 2 сек');
    });

  const testSecureStore = () =>
    run('Keychain', async () => {
      const value = new Date().toLocaleTimeString('ru-RU');
      await SecureStore.setItemAsync('shell_ping', value);
      setSecureVal(value);
      setStatus(`Сохранено в Keychain: ${value}`);
    });

  const testPhotoPicker = () =>
    run('Фото', async () => {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setStatus('Нет доступа к галерее');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
      });
      if (res.canceled) {
        setStatus('Выбор фото отменён');
      } else {
        setStatus(`Выбрано фото: ${res.assets[0].width}x${res.assets[0].height}`);
      }
    });

  const testShare = () =>
    run('Share', async () => {
      const file = new FileSystem.File(FileSystem.Paths.cache, 'expo-shell-ping.txt');
      file.write(`Expo Shell alive @ ${new Date().toISOString()}\n`);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri);
        setStatus('Share Sheet открыт');
      } else {
        Alert.alert('Sharing недоступен');
      }
    });

  const testClipboard = () =>
    run('Буфер', async () => {
      await Clipboard.setStringAsync('http://192.168.1.61:8090/health');
      setStatus('URL OTA-сервера скопирован');
    });

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Expo iOS Shell</Text>
        <Text style={styles.subtitle}>
          {Device.modelName ?? Platform.OS} · iOS {Device.osVersion ?? '?'}
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>OTA СТАТУС</Text>
          <Text style={styles.cardValue}>{otaInfo}</Text>
          <Text style={styles.cardHint}>runtime {Updates.runtimeVersion ?? '1.0.0'}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>ПОСЛЕДНЕЕ ДЕЙСТВИЕ</Text>
          <Text style={styles.cardValue}>{status}</Text>
          {secureVal ? (
            <Text style={styles.cardHint}>Keychain: {secureVal}</Text>
          ) : null}
        </View>

        <Pressable style={[styles.btn, styles.btnPrimary]} onPress={checkOta}>
          <Text style={styles.btnText}>Проверить OTA обновление</Text>
        </Pressable>

        <View style={styles.grid}>
          <Pressable style={styles.tile} onPress={testHaptic}>
            <Text style={styles.tileText}>Haptics</Text>
          </Pressable>
          <Pressable style={styles.tile} onPress={testFaceId}>
            <Text style={styles.tileText}>Face ID</Text>
          </Pressable>
          <Pressable style={styles.tile} onPress={testNotification}>
            <Text style={styles.tileText}>Уведомление</Text>
          </Pressable>
          <Pressable style={styles.tile} onPress={testSecureStore}>
            <Text style={styles.tileText}>Keychain</Text>
          </Pressable>
          <Pressable style={styles.tile} onPress={testPhotoPicker}>
            <Text style={styles.tileText}>Фото</Text>
          </Pressable>
          <Pressable style={styles.tile} onPress={testShare}>
            <Text style={styles.tileText}>Share</Text>
          </Pressable>
          <Pressable style={styles.tile} onPress={testClipboard}>
            <Text style={styles.tileText}>Буфер</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Dashboard />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0b0f14' },
  container: { padding: 20, gap: 14 },
  title: { fontSize: 30, fontWeight: '700', color: '#f3f6fa' },
  subtitle: { fontSize: 14, color: '#8a97a8', marginTop: -8, marginBottom: 4 },
  card: {
    backgroundColor: '#151c26',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#232e3d',
  },
  cardLabel: { fontSize: 11, fontWeight: '700', color: '#6b7b90', letterSpacing: 1 },
  cardValue: { fontSize: 16, fontWeight: '600', color: '#e8eef6', marginTop: 6 },
  cardHint: { fontSize: 12, color: '#7d8fa6', marginTop: 4 },
  btn: {
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  btnPrimary: { backgroundColor: '#2d7ff9' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    width: '48%',
    backgroundColor: '#18212d',
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#263244',
  },
  tileText: { color: '#e8eef6', fontSize: 15, fontWeight: '600' },
});
