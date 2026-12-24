import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassView } from 'expo-glass-effect';
import { SymbolView } from 'expo-symbols';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

export default function GlassDemoScreen() {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const onPressIn = () => {
    scale.value = withSpring(0.94, { damping: 14, stiffness: 320 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  const onPressOut = () => {
    scale.value = withSpring(1, { damping: 12, stiffness: 260 });
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0a2540', '#1d103a', '#051923']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.orb, styles.orbBlue]} />
      <View style={[styles.orb, styles.orbPurple]} />

      <GlassView
        glassEffectStyle="regular"
        isInteractive
        colorScheme="dark"
        style={styles.card}
      >
        <SymbolView
          name="sparkles"
          size={32}
          tintColor="#FFFFFF"
          style={{ marginBottom: 10 }}
        />
        <Text style={styles.title}>Настоящий Liquid Glass</Text>
        <Text style={styles.subtitle}>
          UIGlassEffect + SF Symbols + Reanimated 4 на UI-потоке
        </Text>
      </GlassView>

      <Animated.View style={animatedStyle}>
        <Pressable onPressIn={onPressIn} onPressOut={onPressOut}>
          <GlassView
            glassEffectStyle={{ style: 'clear', animate: true }}
            isInteractive
            colorScheme="dark"
            style={styles.button}
          >
            <SymbolView name="hand.tap.fill" size={20} tintColor="#FFFFFF" />
            <Text style={styles.buttonText}>Зажми для пружины</Text>
          </GlassView>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 20,
    backgroundColor: '#000000',
  },
  orb: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
  },
  orbBlue: {
    backgroundColor: '#0A84FF',
    opacity: 0.45,
    top: '18%',
    left: -50,
  },
  orbPurple: {
    backgroundColor: '#BF5AF2',
    opacity: 0.4,
    bottom: '18%',
    right: -50,
  },
  card: {
    width: '100%',
    borderRadius: 28,
    padding: 26,
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.78)',
    textAlign: 'center',
    marginTop: 6,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 26,
    paddingVertical: 15,
    borderRadius: 999,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
