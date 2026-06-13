import { Ionicons } from '@expo/vector-icons'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { ActivityIndicator, View } from 'react-native'
import { colors } from '../theme'
import { useAuth } from '../context/AuthContext'
import { DashboardScreen } from '../screens/DashboardScreen'
import { HistoryScreen } from '../screens/HistoryScreen'
import { LoginScreen } from '../screens/LoginScreen'
import { ProductsScreen } from '../screens/ProductsScreen'
import { RegisterScreen } from '../screens/RegisterScreen'
import { SalesScreen } from '../screens/SalesScreen'
import { SettingsScreen } from '../screens/SettingsScreen'
import { SubscriptionScreen } from '../screens/SubscriptionScreen'

const Stack = createNativeStackNavigator()
const Tabs = createBottomTabNavigator()

function TabIcon({ name, color, size }) {
  return <Ionicons name={name} color={color} size={size} />
}

function AppTabs() {
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: {
          height: 62,
          borderTopColor: colors.border,
          backgroundColor: colors.surface,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tabs.Screen name="Dashboard" component={DashboardScreen} options={{ tabBarIcon: (p) => <TabIcon name="grid-outline" {...p} /> }} />
      <Tabs.Screen name="Sales" component={SalesScreen} options={{ tabBarIcon: (p) => <TabIcon name="cart-outline" {...p} /> }} />
      <Tabs.Screen name="Products" component={ProductsScreen} options={{ tabBarIcon: (p) => <TabIcon name="cube-outline" {...p} /> }} />
      <Tabs.Screen name="History" component={HistoryScreen} options={{ tabBarIcon: (p) => <TabIcon name="time-outline" {...p} /> }} />
      <Tabs.Screen name="Settings" component={SettingsScreen} options={{ tabBarIcon: (p) => <TabIcon name="settings-outline" {...p} /> }} />
    </Tabs.Navigator>
  )
}

export function AppNavigator() {
  const { user, loading, isSubscriptionActive } = useAuth()

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.brand} />
      </View>
    )
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!user ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      ) : !isSubscriptionActive() ? (
        <Stack.Screen name="Subscription" component={SubscriptionScreen} />
      ) : (
        <>
          <Stack.Screen name="Main" component={AppTabs} />
          <Stack.Screen name="Subscription" component={SubscriptionScreen} />
        </>
      )}
    </Stack.Navigator>
  )
}
