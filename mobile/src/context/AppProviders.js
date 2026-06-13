import { NavigationContainer } from '@react-navigation/native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider } from './AuthContext'
import { ProductsProvider } from './ProductsContext'
import { SalesProvider } from './SalesContext'
import { SettingsProvider } from './SettingsContext'

export function AppProviders({ children }) {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <AuthProvider>
          <SettingsProvider>
            <ProductsProvider>
              <SalesProvider>
                {children}
              </SalesProvider>
            </ProductsProvider>
          </SettingsProvider>
        </AuthProvider>
      </NavigationContainer>
    </SafeAreaProvider>
  )
}
