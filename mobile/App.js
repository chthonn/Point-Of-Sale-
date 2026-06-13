import 'react-native-get-random-values'
import 'react-native-url-polyfill/auto'
import { StatusBar } from 'expo-status-bar'
import { AppProviders } from './src/context/AppProviders'
import { AppNavigator } from './src/navigation/AppNavigator'

export default function App() {
  return (
    <AppProviders>
      <StatusBar style="dark" />
      <AppNavigator />
    </AppProviders>
  )
}
