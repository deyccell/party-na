/**
 * src/app/_layout.tsx
 *
 * Root layout for the party-na brawler. Locks landscape orientation and hides
 * the status bar so the game runs full-screen on iOS.
 */

import { useEffect } from 'react';
import { StatusBar } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';

import { ThemeProvider, DefaultTheme } from 'expo-router';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    void ScreenOrientation.lockAsync(
      ScreenOrientation.OrientationLock.LANDSCAPE_LEFT
    );
    StatusBar.setHidden(true);
    return () => {
      void ScreenOrientation.unlockAsync();
      StatusBar.setHidden(false);
    };
  }, []);

  return (
    <ThemeProvider value={DefaultTheme}>{children}</ThemeProvider>
  );
}
