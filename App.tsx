import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppProvider, useApp } from './src/context/AppContext';
import { colors } from './src/components/theme';
import DashboardScreen from './src/screens/DashboardScreen';
import EnxovalScreen from './src/screens/EnxovalScreen';
import FinanciamentoScreen from './src/screens/FinanciamentoScreen';
import JurosObraScreen from './src/screens/JurosObraScreen';
import ParcelasEntradaScreen from './src/screens/ParcelasEntradaScreen';

const Tab = createBottomTabNavigator();

function TabsNavigator() {
  const { state } = useApp();
  const pendentesEntrada = state.parcelasEntrada.filter(p => !p.pago).length;
  const pendentesFinanc = state.financiamento.filter(p => !p.pago).length;

  if (state.loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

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
        name="Dashboard"
        component={DashboardScreen}
        options={{
          title: 'Início',
          headerTitle: 'Minha Casa',
          tabBarIcon: ({ color, size }) => <Text style={{ fontSize: size, color }}>📊</Text>,
        }}
      />
      <Tab.Screen
        name="Entrada"
        component={ParcelasEntradaScreen}
        options={{
          title: 'Entrada',
          headerTitle: 'Parcelas da Entrada',
          tabBarIcon: ({ color, size }) => <Text style={{ fontSize: size, color }}>🏠</Text>,
          tabBarBadge: pendentesEntrada > 0 ? pendentesEntrada : undefined,
        }}
      />
      <Tab.Screen
        name="Financiamento"
        component={FinanciamentoScreen}
        options={{
          title: 'Financiamento',
          headerTitle: 'Financiamento',
          tabBarIcon: ({ color, size }) => <Text style={{ fontSize: size, color }}>🏦</Text>,
          tabBarBadge: pendentesFinanc > 0 ? pendentesFinanc : undefined,
        }}
      />
      <Tab.Screen
        name="JurosObra"
        component={JurosObraScreen}
        options={{
          title: 'Juros Obra',
          headerTitle: 'Juros de Obra',
          tabBarIcon: ({ color, size }) => <Text style={{ fontSize: size, color }}>🏗️</Text>,
        }}
      />
      <Tab.Screen
        name="Enxoval"
        component={EnxovalScreen}
        options={{
          title: 'Enxoval',
          headerTitle: 'Enxoval da Casa',
          tabBarIcon: ({ color, size }) => <Text style={{ fontSize: size, color }}>🛋️</Text>,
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
