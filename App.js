import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppProvider, useApp } from './src/context/AppContext';
import { colors } from './src/components/theme';
import ParcelasEntradaScreen from './src/screens/ParcelasEntradaScreen';
import FinanciamentoScreen from './src/screens/FinanciamentoScreen';
import EnxovalScreen from './src/screens/EnxovalScreen';

const Tab = createBottomTabNavigator();

function BadgeCount({ count }) {
  if (!count) return null;
  return (
    <Text style={{
      position: 'absolute',
      top: -4,
      right: -8,
      backgroundColor: colors.danger,
      color: '#fff',
      fontSize: 9,
      fontWeight: '800',
      borderRadius: 8,
      paddingHorizontal: 4,
      paddingVertical: 1,
      minWidth: 16,
      textAlign: 'center',
    }}>
      {count}
    </Text>
  );
}

function TabsNavigator() {
  const { state } = useApp();
  const pendentesEntrada = state.parcelasEntrada.filter(p => !p.pago).length;
  const pendentesFinanc = state.financiamento.filter(p => !p.pago).length;

  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.card },
        headerTitleStyle: { fontWeight: '700', fontSize: 17, color: colors.text },
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tab.Screen
        name="Entrada"
        component={ParcelasEntradaScreen}
        options={{
          title: 'Entrada',
          headerTitle: 'Parcelas da Entrada',
          tabBarIcon: ({ color, size }) => (
            <Text style={{ fontSize: size, color }}>🏠</Text>
          ),
          tabBarBadge: pendentesEntrada > 0 ? pendentesEntrada : undefined,
        }}
      />
      <Tab.Screen
        name="Financiamento"
        component={FinanciamentoScreen}
        options={{
          title: 'Financiamento',
          headerTitle: 'Financiamento',
          tabBarIcon: ({ color, size }) => (
            <Text style={{ fontSize: size, color }}>🏦</Text>
          ),
          tabBarBadge: pendentesFinanc > 0 ? pendentesFinanc : undefined,
        }}
      />
      <Tab.Screen
        name="Enxoval"
        component={EnxovalScreen}
        options={{
          title: 'Enxoval',
          headerTitle: 'Enxoval da Casa',
          tabBarIcon: ({ color, size }) => (
            <Text style={{ fontSize: size, color }}>🛋️</Text>
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <NavigationContainer>
          <TabsNavigator />
        </NavigationContainer>
        <StatusBar style="auto" />
      </AppProvider>
    </SafeAreaProvider>
  );
}
