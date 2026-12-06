/**
 * src/app/_layout.tsx
 *
 * Root layout for the party-na brawler.
 *
 * IMPORTANT: Expo Router does not pass the child routes to a layout as
 * `children`. A layout must render a navigator — here `<Slot />` — or nothing
 * will be displayed (the classic blank-screen bug). The app launches in
 * landscape natively (`app.json`), so the runtime orientation lock is only a
 * best-effort safeguard and never blocks the first paint.
 */

// Imported first so gesture-handler initialises before any gesture is used.
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as SplashScreen from 'expo-splash-screen';

import { Slot, ThemeProvider, DarkTheme } from 'expo-router';

// Hold the native splash until React has mounted its first frame, so the user
// never sees an un-themed flash before the menu paints.
void SplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore: the splash may already be hidden (e.g. fast refresh).
});

// Neo-Brutalist cream background matching the menus, so the root container is
// never white while routes mount.
const AppTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#FFF3D6',
    card: '#FFF3D6',
  },
};

export default function RootLayout() {
  useEffect(() => {
    // Dismiss the splash immediately on mount. Never gate this on the
    // orientation lock, which can be slow or hang on some iOS devices.
    void SplashScreen.hideAsync().catch(() => {});

    // Fire-and-forget orientation lock. Any failure is non-fatal because the
    // native manifest already restricts the app to landscape.
    (async () => {
      try {
        await ScreenOrientation.lockAsync(
          ScreenOrientation.OrientationLock.LANDSCAPE_RIGHT
        );
      } catch {
        // Best-effort only — keep the app running regardless.
      }
    })();
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <ThemeProvider value={AppTheme}>
        <View style={styles.root}>
          <Slot />
        </View>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFF3D6',
  },
});
