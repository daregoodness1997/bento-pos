import React, { useMemo, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Button, Card, Field, Muted, SectionLabel, Stat, colors } from '@/components/ui';
import { useStore } from '@/context/StoreContext';
import { uid } from '@/utils/uid';
import type { InventoryItem } from '@/types/store';
import { stockLevels } from '@/utils/finance';

const emptyForm = { name: '', category: 'Restaurant', unit: 'pcs', openingStock: '', cost: '', reorderLevel: '', targetLevel: '' };

export function InventoryScreen() {
  const { data, updateData } = useStore();
  const insets = useSafeAreaInsets();
  const levels = stockLevels(data);
  const lowCount = useMemo(() => data.inventory.filter((i) => (levels[i.id] ?? 0) <= i.reorderLevel).length, [data.inventory, levels]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const openAdd = () => { setEditingId(null); setForm(emptyForm); setOpen(true); };
  const openEdit = (item: InventoryItem) => {
    setEditingId(item.id);
    setForm({
      name: item.name, category: item.category, unit: item.unit,
      openingStock: String(item.openingStock), cost: String(item.cost),
      reorderLevel: String(item.reorderLevel), targetLevel: String(item.targetLevel),
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.name.trim()) return Alert.alert('Missing info', 'Inventory name is required.');
    const reorder = Number(form.reorderLevel) || 0;
    const next: InventoryItem = {
      id: editingId || uid(),
      name: form.name.trim(),
      category: form.category.trim() || 'Restaurant',
      unit: form.unit.trim() || 'pcs',
      openingStock: Number(form.openingStock) || 0,
      cost: Number(form.cost) || 0,
      reorderLevel: reorder,
      targetLevel: Number(form.targetLevel) || reorder * 2 || 0,
    };
    await updateData((current) => ({
      ...current,
      inventory: editingId ? current.inventory.map((i) => (i.id === editingId ? next : i)) : [next, ...current.inventory],
    }));
    setOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ padding: 20, paddingTop: insets.top + 12, paddingBottom: 14, gap: 12, borderBottomWidth: 1, borderBottomColor: colors.lineSoft }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <View style={{ gap: 4, flex: 1 }}>
            <Text style={{ color: colors.faint, fontSize: 12, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase' }}>Stock</Text>
            <Text style={{ color: colors.text, fontSize: 30, fontWeight: '700', letterSpacing: -0.4 }}>Inventory</Text>
          </View>
          <View style={{ gap: 8, alignItems: 'flex-end' }}>
            <Badge label={lowCount ? `${lowCount} low` : 'Healthy'} tone={lowCount ? 'danger' : 'mint'} />
            <Button label="Add item" onPress={openAdd} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <Stat label="Tracked" value={String(data.inventory.length)} />
          <Stat label="Low stock" value={String(lowCount)} tone={lowCount ? 'danger' : 'mint'} />
        </View>
      </View>

      <FlatList
        data={data.inventory}
        keyExtractor={(item: InventoryItem) => item.id}
        contentContainerStyle={{ padding: 20, gap: 10 }}
        ListEmptyComponent={
          <Card style={{ paddingVertical: 28, gap: 12 }}>
            <SectionLabel>No inventory</SectionLabel>
            <Muted>Add your first inventory item to track stock levels.</Muted>
            <Button label="Add inventory item" onPress={openAdd} />
          </Card>
        }
        renderItem={({ item }: { item: InventoryItem }) => {
          const level = levels[item.id] ?? 0;
          const low = level <= item.reorderLevel;
          const ratio = item.targetLevel > 0 ? Math.max(0, Math.min(1, level / item.targetLevel)) : 0;
          return (
            <Pressable onPress={() => openEdit(item)}>
              <Card style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>{item.name}</Text>
                    <Text style={{ color: colors.muted, fontSize: 13 }}>{item.category} · Reorder at {item.reorderLevel} {item.unit}</Text>
                  </View>
                  <Badge label={low ? 'Low' : 'OK'} tone={low ? 'danger' : 'mint'} />
                </View>
                <View style={{ height: 6, backgroundColor: colors.bgAlt, borderWidth: 1, borderColor: colors.lineSoft, borderRadius: 999, overflow: 'hidden' }}>
                  <View style={{ height: '100%', width: `${ratio * 100}%`, backgroundColor: low ? colors.danger : colors.signal }} />
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ color: low ? colors.danger : colors.text, fontSize: 22, fontWeight: '700', letterSpacing: -0.3 }}>
                    {level} <Text style={{ fontSize: 14, color: colors.muted, fontWeight: '600' }}>{item.unit}</Text>
                  </Text>
                  <Text style={{ color: colors.faint, fontSize: 12, fontWeight: '600' }}>Tap to edit</Text>
                </View>
              </Card>
            </Pressable>
          );
        }}
      />

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: 'rgba(17,29,46,0.28)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, gap: 12, maxHeight: '88%' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: colors.text, fontSize: 24, fontWeight: '700' }}>{editingId ? 'Edit item' : 'Add inventory'}</Text>
              <Pressable onPress={() => setOpen(false)}><Text style={{ color: colors.signal, fontSize: 15, fontWeight: '700' }}>Close</Text></Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10, paddingBottom: 24 }}>
              <Field label="Name" value={form.name} onChangeText={(v: string) => setForm((f) => ({ ...f, name: v }))} placeholder="Item name" />
              <Field label="Category" value={form.category} onChangeText={(v: string) => setForm((f) => ({ ...f, category: v }))} placeholder="Restaurant" />
              <Field label="Unit" value={form.unit} onChangeText={(v: string) => setForm((f) => ({ ...f, unit: v }))} placeholder="pcs, kg, bag" />
              <Field label="Opening stock" value={form.openingStock} onChangeText={(v: string) => setForm((f) => ({ ...f, openingStock: v }))} keyboardType="numeric" placeholder="0" />
              <Field label="Cost" value={form.cost} onChangeText={(v: string) => setForm((f) => ({ ...f, cost: v }))} keyboardType="numeric" placeholder="0" />
              <Field label="Reorder level" value={form.reorderLevel} onChangeText={(v: string) => setForm((f) => ({ ...f, reorderLevel: v }))} keyboardType="numeric" placeholder="0" />
              <Field label="Target level" value={form.targetLevel} onChangeText={(v: string) => setForm((f) => ({ ...f, targetLevel: v }))} keyboardType="numeric" placeholder="Optional" />
              <Button label={editingId ? 'Save changes' : 'Add item'} onPress={save} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
