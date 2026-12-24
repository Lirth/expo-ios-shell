import 'react-native-reanimated';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000000' }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#000000' },
          headerTintColor: '#0A84FF',
          headerTitleStyle: { color: '#FFFFFF' },
          headerLargeTitle: true,
          headerLargeTitleStyle: { color: '#FFFFFF' },
          headerLargeStyle: { backgroundColor: '#000000' },
          contentStyle: { backgroundColor: '#000000' },
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            title: 'Настройки',
          }}
        />
        <Stack.Screen
          name="glass"
          options={{
            title: 'Liquid Glass',
            headerLargeTitle: false,
          }}
        />
      </Stack>
    </GestureHandlerRootView>
  );
}
