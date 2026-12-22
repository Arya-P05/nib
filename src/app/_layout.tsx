import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { JournalProvider } from '../lib/store';
import { paper } from '../lib/journal';

export const unstable_settings = { anchor: 'index' };

export default function Layout() {
  const [loaded, error] = useFonts({
    Schoolbell: require('../../design-system/fonts/Schoolbell-Regular.ttf'),
    MonaSans: require('../../design-system/fonts/MonaSans.ttf'),
  });
  if (!loaded && !error) return null;
  return <SafeAreaProvider><JournalProvider><StatusBar style="dark" />
    <Stack screenOptions={{headerShown:false, contentStyle:{backgroundColor:paper}, animation:'slide_from_bottom'}}>
      <Stack.Screen name="index" options={{animation:'none'}} />
      <Stack.Screen name="compose" options={{gestureEnabled:false}} />
    </Stack>
  </JournalProvider></SafeAreaProvider>;
}
