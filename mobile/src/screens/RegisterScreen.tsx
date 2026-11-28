import React, { useMemo, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Button, Card, Divider, Field, Muted, SectionLabel, Stat, colors } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { formatNaira } from '@/utils/format';
import { defaultPrinterConfig, printSale } from '@/services/printer';
import type { CartLine, InventoryItem, MenuItem, SaleRecord } from '@/types/store';
import { dateKey } from '@/store/seed';
import { uid } from '@/utils/uid';

const emptyItem = { name: '', price: '', category: '', inventoryItemId: '' };

export function RegisterScreen() {
  const { data, currentUser, updateData } = useStore();
  const insets = useSafeAreaInsets();
  const [cart, setCart] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyItem);
  const total = useMemo(() => cart.reduce((s, l) => s + l.price * l.quantity, 0), [cart]);
  const count = useMemo(() => cart.reduce((s, l) => s + l.quantity, 0), [cart]);

  const add = (item: MenuItem) => {
    setCart((prev) => {
      const found = prev.find((l) => l.id === item.id);
      if (found) return prev.map((l) => l.id === item.id ? { ...l, quantity: l.quantity + 1 } : l);
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const remove = (id: string) => {
    setCart((prev) => prev.flatMap((l) => (l.id === id ? (l.quantity > 1 ? [{ ...l, quantity: l.quantity - 1 }] : []) : [l])));
  };

  const pickInventory = (inv: InventoryItem) => {
    setForm({
      name: inv.name,
      price: inv.cost ? String(inv.cost) : '',
      category: inv.category || data.settings.departments[0] || 'General',
      inventoryItemId: inv.id,
    });
  };

  const saveItem = async () => {
    if (!form.name.trim()) return Alert.alert('Missing info', 'Item name is required.');
    const price = Number(form.price);
    if (!Number.isFinite(price) || price < 0) return Alert.alert('Invalid price', 'Enter a valid price.');
    const item: MenuItem = {
      id: uid(),
      name: form.name.trim(),
      price,
      category: form.category.trim() || data.settings.departments[0] || 'General',
      prepTime: 5,
      tone: 'signal',
      recipe: form.inventoryItemId ? [{ itemId: form.inventoryItemId, quantity: 1 }] : [],
    };
    await updateData((current) => ({ ...current, menu: [item, ...current.menu] }));
    setForm(emptyItem);
    setOpen(false);
  };

  const checkout = async (tender: 'Cash' | 'Transfer' | 'POS') => {
    if (!cart.length || !currentUser) return;
    const now = new Date();
    const sale: SaleRecord = {
      id: uid(), date: dateKey(now), time: now.toLocaleTimeString(), createdAt: now.toISOString(),
      channel: 'Register', department: cart[0].category, orderType: 'Dine in', tender, status: 'Paid',
      staffId: currentUser.id, items: cart.map((l) => `${l.name} x${l.quantity}`).join(', '),
      lines: cart.map((l) => ({ name: l.name, quantity: l.quantity, unitPrice: l.price, cost: 0, itemId: l.id, recipe: l.recipe })),
      subtotal: total, vat: 0, total, amountPaid: total,
    };
    await updateData((current) => ({ ...current, sales: [sale, ...current.sales] }));
    setCart([]);
    try { await printSale(sale, data.settings.storeName, defaultPrinterConfig()); } catch {}
    Alert.alert('Sale recorded', `${formatNaira(total)} paid by ${tender}.`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ padding: 20, paddingTop: insets.top + 12, paddingBottom: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: colors.lineSoft }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <View style={{ gap: 4, flex: 1 }}>
            <Text style={{ color: colors.faint, fontSize: 12, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase' }}>{data.settings.storeName}</Text>
            <Text style={{ color: colors.text, fontSize: 30, fontWeight: '700', letterSpacing: -0.4 }}>Register</Text>
          </View>
          <View style={{ gap: 8, alignItems: 'flex-end' }}>
            <Badge label={data.settings.setupComplete ? 'Ready' : 'Setup needed'} tone={data.settings.setupComplete ? 'mint' : 'signal'} />
            <Button label="Add item" onPress={() => setOpen(true)} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <Stat label="Items" value={String(data.menu.length)} />
          <Stat label="In ticket" value={String(count)} tone={count ? 'signal' : undefined} />
          <Stat label="Total" value={formatNaira(total)} tone={total ? 'signal' : undefined} />
        </View>
      </View>

      <FlatList
        data={data.menu}
        keyExtractor={(item: MenuItem) => item.id}
        contentContainerStyle={{ padding: 20, paddingBottom: 220, gap: 10 }}
        ListEmptyComponent={
          <Card style={{ paddingVertical: 28, gap: 12 }}>
            <SectionLabel>No menu items</SectionLabel>
            <Muted>Add a register item to start selling.</Muted>
            <Button label="Add register item" onPress={() => setOpen(true)} />
          </Card>
        }
        renderItem={({ item }: { item: MenuItem }) => {
          const qty = cart.find((l) => l.id === item.id)?.quantity ?? 0;
          return (
            <Pressable onPress={() => add(item)} style={({ pressed }: any) => ({ padding: 16, borderWidth: 1, borderColor: qty ? colors.signal : colors.line, backgroundColor: pressed ? colors.surface2 : colors.surface, gap: 10, borderRadius: 16 })}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>{item.name}</Text>
                  <Text style={{ color: colors.muted, fontSize: 13 }}>{item.category}</Text>
                </View>
                <Text style={{ color: colors.signal, fontSize: 16, fontWeight: '700' }}>{formatNaira(item.price)}</Text>
              </View>
              {qty > 0 && (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ color: colors.muted, fontSize: 13 }}>{qty} in ticket</Text>
                  <Pressable onPress={() => remove(item.id)} hitSlop={8} style={{ paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1, borderColor: colors.line, borderRadius: 10 }}>
                    <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700' }}>Remove one</Text>
                  </Pressable>
                </View>
              )}
            </Pressable>
          );
        }}
      />

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: Math.max(insets.bottom, 16), backgroundColor: colors.bgAlt, borderTopWidth: 1, borderTopColor: colors.line, gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={{ color: colors.faint, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' }}>Ticket total</Text>
            <Text style={{ color: colors.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.4 }}>{formatNaira(total)}</Text>
          </View>
          {cart.length > 0 && <Pressable onPress={() => setCart([])}><Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600' }}>Clear</Text></Pressable>}
        </View>
        <Divider />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Button label="Cash" onPress={() => checkout('Cash')} disabled={!cart.length} /></View>
          <View style={{ flex: 1 }}><Button label="Transfer" onPress={() => checkout('Transfer')} disabled={!cart.length} variant="ghost" /></View>
          <View style={{ flex: 1 }}><Button label="POS" onPress={() => checkout('POS')} disabled={!cart.length} variant="ghost" /></View>
        </View>
      </View>

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: 'rgba(17,29,46,0.28)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, gap: 12, maxHeight: '90%' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: colors.text, fontSize: 24, fontWeight: '700' }}>Add register item</Text>
              <Pressable onPress={() => setOpen(false)}><Text style={{ color: colors.signal, fontSize: 15, fontWeight: '700' }}>Close</Text></Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 24 }}>
              {data.inventory.length > 0 && (
                <View style={{ gap: 8 }}>
                  <SectionLabel>From inventory</SectionLabel>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {data.inventory.map((inv) => {
                      const selected = form.inventoryItemId === inv.id;
                      return (
                        <Pressable key={inv.id} onPress={() => pickInventory(inv)} style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: selected ? colors.signal : colors.line, backgroundColor: selected ? colors.signalSoft : colors.bgAlt }}>
                          <Text style={{ color: selected ? colors.signal : colors.text, fontSize: 13, fontWeight: '700' }}>{inv.name}</Text>
                          <Text style={{ color: colors.muted, fontSize: 11 }}>{inv.category}</Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              )}
              <Field label="Name" value={form.name} onChangeText={(v: string) => setForm((f) => ({ ...f, name: v }))} placeholder="Item name" />
              <Field label="Price" value={form.price} onChangeText={(v: string) => setForm((f) => ({ ...f, price: v }))} keyboardType="numeric" placeholder="0" />
              <Field label="Category" value={form.category} onChangeText={(v: string) => setForm((f) => ({ ...f, category: v }))} placeholder={data.settings.departments[0] || 'General'} />
              {form.inventoryItemId ? <Muted>Linked to inventory item. Stock will be deducted by recipe on sale.</Muted> : <Muted>Custom item, or pick from inventory above.</Muted>}
              <Button label="Add to register" onPress={saveItem} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
