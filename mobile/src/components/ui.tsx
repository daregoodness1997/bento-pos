import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

type AnyProps = Record<string, any>;

export const colors = {
  bg: '#0c1214',
  bgAlt: '#121b1d',
  surface: '#162123',
  surface2: '#1c292b',
  line: '#2a3a3c',
  lineSoft: '#203032',
  text: '#f4efe3',
  muted: '#95a5a0',
  faint: '#6f807c',
  signal: '#f0a523',
  signalSoft: '#3d2d11',
  danger: '#e06a57',
  mint: '#87c3a1',
  ink: '#17120b',
};

export function Screen({ children, style, scroll = false }: { children: React.ReactNode; style?: any; scroll?: boolean }) {
  if (scroll) {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={[styles.screenContent, style]} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }
  return <SafeAreaView style={[styles.screen, styles.screenContent, style]} edges={['top', 'left', 'right']}>{children}</SafeAreaView>;
}

export function Card({ children, style }: { children: React.ReactNode; style?: any }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Title({ children, style }: { children: React.ReactNode; style?: any }) {
  return <Text style={[styles.title, style]}>{children}</Text>;
}

export function Muted({ children, style }: { children: React.ReactNode; style?: any }) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

export function Stat({ label, value, tone }: { label: string; value: string; tone?: 'signal' | 'mint' | 'danger' }) {
  const valueColor = tone === 'signal' ? colors.signal : tone === 'mint' ? colors.mint : tone === 'danger' ? colors.danger : colors.text;
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color: valueColor }]}>{value}</Text>
    </View>
  );
}

export function Badge({ label, tone = 'muted' }: { label: string; tone?: 'muted' | 'signal' | 'mint' | 'danger' }) {
  const map = {
    muted: { bg: colors.surface2, color: colors.muted, border: colors.line },
    signal: { bg: colors.signalSoft, color: colors.signal, border: '#5a4318' },
    mint: { bg: '#182c24', color: colors.mint, border: '#2d4a3a' },
    danger: { bg: '#2f1c19', color: colors.danger, border: '#5a332d' },
  }[tone];
  return (
    <View style={[styles.badge, { backgroundColor: map.bg, borderColor: map.border }]}>
      <Text style={[styles.badgeText, { color: map.color }]}>{label}</Text>
    </View>
  );
}

export function Button({ label, onPress, variant = 'primary', disabled }: { label: string; onPress: () => void; variant?: 'primary' | 'ghost'; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }: any) => [
        styles.btn,
        variant === 'primary' ? styles.btnPrimary : styles.btnGhost,
        pressed && !disabled && { opacity: 0.88 },
        disabled && { opacity: 0.45 },
      ]}
    >
      <Text style={[styles.btnText, variant === 'primary' ? styles.btnTextPrimary : styles.btnTextGhost]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, ...props }: AnyProps & { label: string }) {
  return (
    <View style={{ gap: 7 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.faint} style={styles.input} {...props} />
    </View>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  screenContent: { padding: 20, paddingBottom: 28, gap: 16 },
  card: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, padding: 16, gap: 12, borderRadius: 16 },
  title: { color: colors.text, fontSize: 32, fontWeight: '700', letterSpacing: -0.5, lineHeight: 36 },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  sectionLabel: { color: colors.faint, fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  stat: { gap: 4 },
  statLabel: { color: colors.faint, fontSize: 12, fontWeight: '600', letterSpacing: 0.4, textTransform: 'uppercase' },
  statValue: { fontSize: 24, fontWeight: '700', letterSpacing: -0.3 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.3, textTransform: 'uppercase' },
  btn: { paddingVertical: 14, paddingHorizontal: 16, alignItems: 'center', borderWidth: 1, borderRadius: 14 },
  btnPrimary: { backgroundColor: colors.signal, borderColor: colors.signal },
  btnGhost: { backgroundColor: 'transparent', borderColor: colors.line },
  btnText: { fontSize: 15, fontWeight: '700', letterSpacing: 0.1 },
  btnTextPrimary: { color: colors.ink },
  btnTextGhost: { color: colors.text },
  label: { color: colors.muted, fontSize: 12, fontWeight: '600', letterSpacing: 0.4, textTransform: 'uppercase' },
  input: { backgroundColor: colors.bgAlt, borderColor: colors.line, borderWidth: 1, color: colors.text, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16, borderRadius: 12 },
  divider: { height: 1, backgroundColor: colors.lineSoft },
});
