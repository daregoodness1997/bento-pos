import React from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import { useStore } from '@/context/StoreContext';
import { AuthScreen } from '@/screens/AuthScreen';
import { RegisterScreen } from '@/screens/RegisterScreen';
import { InventoryScreen } from '@/screens/InventoryScreen';
import { PrinterScreen } from '@/screens/PrinterScreen';
import { SettingsScreen } from '@/screens/SettingsScreen';
import { colors } from '@/components/ui';

const Tab = createBottomTabNavigator();
const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: colors.bg, card: colors.surface, border: colors.line, text: colors.text, primary: colors.signal } };

function TabIcon({ name, focused }: { name: any; focused: boolean }) {
  return (
    <View style={{ width: 44, height: 44, borderWidth: 1, borderColor: focused ? colors.signal : 'transparent', backgroundColor: focused ? colors.signalSoft : 'transparent', alignItems: 'center', justifyContent: 'center', borderRadius: 14 }}>
      <Ionicons name={name} size={22} color={focused ? colors.signal : colors.muted} />
    </View>
  );
}

export function AppNavigator() {
  const { ready, currentUser } = useStore();
  if (!ready) return null;
  if (!currentUser) return <AuthScreen />;
  return (
    <NavigationContainer theme={theme}>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarShowLabel: false,
          tabBarStyle: { backgroundColor: colors.bgAlt, borderTopColor: colors.line, height: 76, paddingTop: 10, paddingBottom: 10 },
        }}
      >
        <Tab.Screen name="Register" component={RegisterScreen} options={{ tabBarIcon: ({ focused }: any) => <TabIcon name={focused ? 'receipt' : 'receipt-outline'} focused={focused} /> }} />
        <Tab.Screen name="Inventory" component={InventoryScreen} options={{ tabBarIcon: ({ focused }: any) => <TabIcon name={focused ? 'cube' : 'cube-outline'} focused={focused} /> }} />
        <Tab.Screen name="Printer" component={PrinterScreen} options={{ tabBarIcon: ({ focused }: any) => <TabIcon name={focused ? 'print' : 'print-outline'} focused={focused} /> }} />
        <Tab.Screen name="Settings" component={SettingsScreen} options={{ tabBarIcon: ({ focused }: any) => <TabIcon name={focused ? 'person-circle' : 'person-circle-outline'} focused={focused} /> }} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
