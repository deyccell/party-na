/**
 * src/app/_layout.tsx
 *
 * Root layout for the party-na brawler.
 *
 * Startup must never block on native orientation calls. The app already
 * launches in landscape because `app.json` sets `"orientation": "landscape"`,
 * so the runtime lock below is only a best-effort safeguard. It runs inside a
 * try/catch and is never awaited before the splash screen is dismissed.
 */

import { useEffect } from 'react';
import { StatusBar } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as SplashScreen from 'expo-splash-screen';

import { ThemeProvider, DarkTheme } from 'expo-router';

// Hold the native splash until React has mounted its first frame, so the user
// never sees a flash of the un-themed root background.
void SplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore: the splash may already be hidden (e.g. fast refresh).
});

// Match the splash/root background to the app's dark theme to avoid a
// white (or otherwise mismatched) flash while the first screen paints.
const AppTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#0B1020',
    card: '#0B1020',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Dismiss the splash immediately on mount. Never gate this on the
    // orientation lock, which can be slow or hang on some iOS devices.
    void SplashScreen.hideAsync().catch(() => {});

    StatusBar.setHidden(true);

    // Fire-and-forget orientation lock. Any failure is non-fatal because the
    // native manifest already restricts the app to landscape.
    (async () => {
      try {
        await ScreenOrientation.lockAsync(
          ScreenOrientation.OrientationLock.LANDSCAPE
        );
      } catch {
        // Best-effort only — keep the app running regardless.
      }
    })();
  }, []);

  return <ThemeProvider value={AppTheme}>{children}</ThemeProvider>;
}
