import React, { useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { router, Stack } from 'expo-router';
import {
  Button,
  Form,
  Host,
  LabeledContent,
  Section,
  Text as SwiftUIText,
  Toggle,
} from '@expo/ui/swift-ui';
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

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export default function HomeScreen() {
  const [status, setStatus] = useState('Готов к работе');
  const [otaInfo, setOtaInfo] = useState('Embedded');
  const [secureVal, setSecureVal] = useState<string>('Пусто');
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    setOtaInfo(
      Updates.isEmbeddedLaunch
        ? 'Embedded'
        : `${Updates.updateId?.slice(0, 8) ?? 'active'}`
    );
    SecureStore.getItemAsync('shell_ping')
      .then((val) => {
        if (val) setSecureVal(val);
      })
      .catch(() => {});
  }, []);

  const tapFeedback = async () => {
    if (!hapticsEnabled) return;
    await Haptics.selectionAsync().catch(() => {});
  };

  const run = async (label: string, fn: () => Promise<void>) => {
    try {
      await tapFeedback();
      setStatus(`${label}...`);
      await fn();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      setStatus(`Ошибка: ${message}`);
    }
  };

  const checkOta = () =>
    run('Проверка OTA', async () => {
      setChecking(true);
      try {
        const res = await Updates.checkForUpdateAsync();
        if (!res.isAvailable) {
          setStatus('Установлена последняя версия');
          return;
        }
        setStatus('Загрузка обновления...');
        await Updates.fetchUpdateAsync();
        if (hapticsEnabled) {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        setStatus('Перезапуск...');
        await Updates.reloadAsync();
      } finally {
        setChecking(false);
      }
    });

  const testHaptic = () =>
    run('Haptics', async () => {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      setStatus('Тактильный отклик отправлен');
    });

  const testFaceId = () =>
    run('Face ID', async () => {
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Подтверди вход в Expo Shell',
      });
      setStatus(res.success ? 'Face ID подтверждён' : `Face ID: ${res.error}`);
    });

  const testNotification = () =>
    run('Уведомление', async () => {
      const { status: perm } = await Notifications.requestPermissionsAsync();
      if (perm !== 'granted') {
        setStatus(`Нет прав: ${perm}`);
        return;
      }
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Expo Shell',
          body: 'Локальные уведомления работают без APNs',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 2,
        },
      });
      setStatus('Уведомление через 2 сек');
    });

  const testSecureStore = () =>
    run('Keychain', async () => {
      const value = new Date().toLocaleTimeString('ru-RU');
      await SecureStore.setItemAsync('shell_ping', value);
      setSecureVal(value);
      setStatus(`Сохранено: ${value}`);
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
        setStatus('Выбор отменён');
      } else {
        setStatus(`Фото: ${res.assets[0].width}×${res.assets[0].height}`);
      }
    });

  const testShare = () =>
    run('Share', async () => {
      const file = new FileSystem.File(FileSystem.Paths.cache, 'expo-shell-ping.txt');
      file.write(`Expo Shell v2 alive @ ${new Date().toISOString()}\n`);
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
      setStatus('URL скопирован в буфер');
    });

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Expo Shell',
          headerLargeTitle: true,
        }}
      />
      <Host style={{ flex: 1 }} colorScheme="dark">
        <Form>
          <Section
            title="Устройство"
            footer={<SwiftUIText>{`Статус: ${status}`}</SwiftUIText>}
          >
            <LabeledContent label="Модель">
              <SwiftUIText>{Device.modelName ?? Platform.OS}</SwiftUIText>
            </LabeledContent>
            <LabeledContent label="Система">
              <SwiftUIText>{`iOS ${Device.osVersion ?? '?'}`}</SwiftUIText>
            </LabeledContent>
            <LabeledContent label="Сборка">
              <SwiftUIText>{`${otaInfo} · v${Updates.runtimeVersion ?? '2.0.0'}`}</SwiftUIText>
            </LabeledContent>
            <Button
              label={checking ? 'Проверка...' : 'Проверить OTA обновление'}
              systemImage="arrow.down.circle"
              onPress={checkOta}
            />
          </Section>

          <Section title="Нативный UI">
            <Button
              label="Liquid Glass & Reanimated"
              systemImage="sparkles"
              onPress={() => router.push('/glass')}
            />
            <Toggle
              label="Тактильный отклик"
              systemImage="iphone.radiowaves.left.and.right"
              isOn={hapticsEnabled}
              onIsOnChange={(val) => {
                setHapticsEnabled(val);
                if (val) {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                }
              }}
            />
          </Section>

          <Section title="Системные модули">
            <Button
              label="Haptics"
              systemImage="hand.tap"
              onPress={testHaptic}
            />
            <Button
              label="Face ID"
              systemImage="faceid"
              onPress={testFaceId}
            />
            <Button
              label="Уведомление (2 сек)"
              systemImage="bell"
              onPress={testNotification}
            />
            <LabeledContent label="Keychain">
              <SwiftUIText>{secureVal}</SwiftUIText>
            </LabeledContent>
            <Button
              label="Записать в Keychain"
              systemImage="key"
              onPress={testSecureStore}
            />
            <Button
              label="Медиатека"
              systemImage="photo"
              onPress={testPhotoPicker}
            />
            <Button
              label="Поделиться файлом"
              systemImage="square.and.arrow.up"
              onPress={testShare}
            />
            <Button
              label="Скопировать URL OTA"
              systemImage="link"
              onPress={testClipboard}
            />
          </Section>
        </Form>
      </Host>
    </>
  );
}
