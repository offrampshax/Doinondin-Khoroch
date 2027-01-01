import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Keyboard, KeyboardResize } from '@capacitor/keyboard';
import { ThemeMode } from '../types/expense';

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function syncNativeStatusBar(theme: ThemeMode): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setBackgroundColor({
      color: theme === 'dark' ? '#101312' : '#F4F7F5',
    });
    await StatusBar.setStyle({
      style: theme === 'dark' ? Style.Dark : Style.Light,
    });
  } catch {
    // StatusBar plugin unavailable on this platform
  }
}

export async function initializeNativeAndroid(options: {
  theme: ThemeMode;
  onBackButton: () => boolean; // return true if handled inside app, false to exit
  onAppResume?: () => void;
}): Promise<() => void> {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  await syncNativeStatusBar(options.theme);

  if (isNativeAndroid()) {
    try {
      await Keyboard.setResizeMode({ mode: KeyboardResize.Body });
    } catch {
      // Ignore keyboard plugin errors if unsupported
    }
  }

  try {
    await SplashScreen.hide({ fadeOutDuration: 220 });
  } catch {
    // Ignore if splash screen already hidden
  }

  const cleanups: Array<() => Promise<void> | void> = [];

  try {
    const backHandle = await CapApp.addListener('backButton', ({ canGoBack }) => {
      const handled = options.onBackButton();
      if (!handled) {
        if (canGoBack && window.history.length > 1) {
          window.history.back();
        } else {
          CapApp.exitApp();
        }
      }
    });
    cleanups.push(() => backHandle.remove());

    const stateHandle = await CapApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive && options.onAppResume) {
        options.onAppResume();
      }
    });
    cleanups.push(() => stateHandle.remove());
  } catch {
    // Ignore listener setup errors outside native shell
  }

  return () => {
    for (const fn of cleanups) {
      Promise.resolve(fn()).catch(() => {});
    }
  };
}
