import React, { useRef, useState } from 'react';
import { Alert, Dimensions, FlatList, Pressable, Text, View } from 'react-native';
import { Badge, Button, Card, Divider, Field, Muted, Screen, SectionLabel, Title, colors } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import type { InventoryItem } from '@/types/store';
import { uid } from '@/utils/uid';
const { width } = Dimensions.get('window');
const SLIDES = [
  { title: 'Sell from one\nregister.', body: 'Take orders, collect payment, and keep daily records in one place.' },
  { title: 'Works offline,\nsyncs later.', body: 'Keep selling when internet drops. Sync when your device is connected.' },
  { title: 'Track stock as\nyou sell.', body: 'Add inventory now or later so you know what is available and what is low.' },
];

export function AuthScreen() {
  const { data, signIn, bootstrapOwner, completeSetup, updateData } = useStore();
  const hasUsers = data.users.length > 0;
  const [mode, setMode] = useState<'login' | 'setup'>('login');
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [invName, setInvName] = useState('');
  const [invUnit, setInvUnit] = useState('pcs');
  const [invStock, setInvStock] = useState('');
  const [invCost, setInvCost] = useState('');
  const [invReorder, setInvReorder] = useState('');
  const carouselRef = useRef<any>(null);

  const showOnboarding = !data.settings.setupComplete && (data.users.length === 0 || !!data.sessionUserId);

  const submitAccount = async () => {
    if (!name.trim() || !email.trim() || !password || pin.length < 4) {
      Alert.alert('Missing info', 'Fill all fields. PIN must be at least 4 digits.');
      return;
    }
    const ok = await bootstrapOwner({ name, email, password, pin });
    if (!ok) {
      Alert.alert('Could not create account', 'An owner account already exists on this device.');
      return;
    }
    setStep(2);
    setTimeout(() => carouselRef.current?.scrollToIndex({ index: 2, animated: true }), 80);
  };

  const submitLogin = () => {
    if (!signIn(email.trim(), password)) Alert.alert('Sign in failed', 'Check your email and password.');
  };

  React.useEffect(() => {
    if (showOnboarding && data.sessionUserId) {
      setStep(2);
      setTimeout(() => carouselRef.current?.scrollToIndex({ index: 2, animated: false }), 50);
    }
  }, [showOnboarding, data.sessionUserId]);

  const addInventory = async () => {
    if (!invName.trim()) return Alert.alert('Missing info', 'Inventory name is required.');
    const item: InventoryItem = {
      id: uid(), name: invName.trim(), category: 'Restaurant', unit: invUnit.trim() || 'pcs',
      openingStock: Number(invStock) || 0, cost: Number(invCost) || 0,
      reorderLevel: Number(invReorder) || 0, targetLevel: (Number(invReorder) || 0) * 2,
    };
    await updateData((current) => ({ ...current, inventory: [item, ...current.inventory] }));
    setInvName(''); setInvStock(''); setInvCost(''); setInvReorder('');
    Alert.alert('Inventory added', `${item.name} was added.`);
  };

  const switchMode = (next: 'login' | 'setup') => { setMode(next); setPassword(''); setPin(''); };

  if (hasUsers && !data.sessionUserId) {
    return (
      <Screen scroll style={{ paddingTop: 56, gap: 20 }}>
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 36, height: 36, backgroundColor: colors.signal, alignItems: 'center', justifyContent: 'center', borderRadius: 12 }}>
              <Text style={{ color: colors.ink, fontSize: 20, fontWeight: '800' }}>B</Text>
            </View>
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700', letterSpacing: -0.2 }}>BentoPOS</Text>
          </View>
          <Badge label={mode === 'setup' ? 'Owner setup' : 'Staff sign in'} tone="signal" />
          <Title style={{ fontSize: 40, lineHeight: 42 }}>{mode === 'setup' ? 'Create owner\naccount.' : 'Open the\nregister.'}</Title>
          <Muted>{mode === 'setup' ? 'Create the owner account for this device.' : 'Sign in to take sales, check stock, and keep records moving.'}</Muted>
        </View>
        <Card style={{ gap: 14 }}>
          <SectionLabel>{mode === 'setup' ? 'Owner account' : 'Account'}</SectionLabel>
          {mode === 'setup' && <Field label="Name" value={name} onChangeText={setName} placeholder="Owner name" />}
          <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@business.com" />
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Password" />
          {mode === 'setup' && <Field label="PIN" value={pin} onChangeText={setPin} keyboardType="number-pad" secureTextEntry maxLength={4} placeholder="4-digit PIN" />}
          <Divider />
          <Button label={mode === 'setup' ? 'Create account' : 'Sign in'} onPress={mode === 'setup' ? submitAccount : submitLogin} />
          {hasUsers && (
            <Pressable onPress={() => switchMode(mode === 'setup' ? 'login' : 'setup')} style={{ paddingVertical: 4 }}>
              <Text style={{ color: colors.muted, textAlign: 'center', fontSize: 14, fontWeight: '600' }}>{mode === 'setup' ? 'Back to sign in' : 'Create owner account'}</Text>
            </Pressable>
          )}
        </Card>
      </Screen>
    );
  }

  return (
    <Screen scroll={false} style={{ paddingHorizontal: 0, paddingBottom: 0, gap: 0 }}>
      <View style={{ paddingTop: 56, paddingHorizontal: 20, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 36, height: 36, backgroundColor: colors.signal, alignItems: 'center', justifyContent: 'center', borderRadius: 12 }}>
            <Text style={{ color: colors.ink, fontSize: 20, fontWeight: '800' }}>B</Text>
          </View>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700', letterSpacing: -0.2 }}>BentoPOS</Text>
        </View>
        <Badge label="Onboarding" tone="signal" />
      </View>

      <FlatList
        ref={carouselRef}
        data={SLIDES}
        keyExtractor={(_: any, i: number) => String(i)}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e: any) => setStep(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item, index }: any) => (
          <View style={{ width, paddingHorizontal: 20, paddingTop: 20, gap: 20, paddingBottom: 24 }}>
            <View style={{ gap: 12 }}>
              <Text style={{ color: colors.faint, fontSize: 12, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase' }}>Step {index + 1} of {SLIDES.length}</Text>
              <Title style={{ fontSize: 40, lineHeight: 42 }}>{item.title}</Title>
              <Muted>{item.body}</Muted>
            </View>

            {index === 0 && (
              <Card style={{ gap: 14 }}>
                <SectionLabel>Owner account</SectionLabel>
                <Field label="Name" value={name} onChangeText={setName} placeholder="Owner name" />
                <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@business.com" />
                <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Password" />
                <Field label="PIN" value={pin} onChangeText={setPin} keyboardType="number-pad" secureTextEntry maxLength={4} placeholder="4-digit PIN" />
                <Divider />
                <Button label="Create account & continue" onPress={submitAccount} />
              </Card>
            )}

            {index === 1 && (
              <Card style={{ gap: 14 }}>
                <SectionLabel>Why BentoPOS</SectionLabel>
                <View style={{ gap: 12 }}>
                  {['Take sales on desktop or mobile', 'Save records locally when offline', 'Sync data when connected', 'Track inventory and vendors'].map((t) => (
                    <View key={t} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.signal }} />
                      <Text style={{ color: colors.text, fontSize: 15, flex: 1 }}>{t}</Text>
                    </View>
                  ))}
                </View>
                <Divider />
                <Button label="Next: Add inventory" onPress={() => carouselRef.current?.scrollToIndex({ index: 2, animated: true })} />
              </Card>
            )}

            {index === 2 && (
              <Card style={{ gap: 14 }}>
                <SectionLabel>Add inventory</SectionLabel>
                <Muted style={{ marginTop: -4 }}>Optional. Add your first stock item now.</Muted>
                <Field label="Item name" value={invName} onChangeText={setInvName} placeholder="e.g. Tomatoes" />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}><Field label="Unit" value={invUnit} onChangeText={setInvUnit} placeholder="pcs/kg" /></View>
                  <View style={{ flex: 1 }}><Field label="Opening stock" value={invStock} onChangeText={setInvStock} keyboardType="numeric" placeholder="0" /></View>
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}><Field label="Cost" value={invCost} onChangeText={setInvCost} keyboardType="numeric" placeholder="0" /></View>
                  <View style={{ flex: 1 }}><Field label="Reorder level" value={invReorder} onChangeText={setInvReorder} keyboardType="numeric" placeholder="0" /></View>
                </View>
                <Divider />
                <Button label="Add inventory item" onPress={addInventory} variant="ghost" />
                <Button label="Finish setup" onPress={completeSetup} disabled={!data.sessionUserId} />
                {data.inventory.length > 0 && <Muted>{data.inventory.length} item(s) added.</Muted>}
              </Card>
            )}
          </View>
        )}
      />

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, paddingVertical: 20 }}>
        {SLIDES.map((_, i) => (
          <View key={i} style={{ width: i === step ? 24 : 8, height: 8, borderRadius: 4, backgroundColor: i === step ? colors.signal : colors.line }} />
        ))}
      </View>
    </Screen>
  );
}
