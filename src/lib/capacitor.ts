import { Capacitor } from '@capacitor/core';

/**
 * Initializes Capacitor native plugins (StatusBar, SplashScreen, Android Back button)
 * only when running inside the native Android or iOS app wrapper.
 * Zero overhead when running in a standard web browser.
 */
export async function initNativeMobile(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    const [{ StatusBar, Style }, { SplashScreen }, { App }] = await Promise.all([
      import('@capacitor/status-bar'),
      import('@capacitor/splash-screen'),
      import('@capacitor/app'),
    ]);

    await StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    if (Capacitor.getPlatform() === 'android') {
      await StatusBar.setBackgroundColor({ color: '#0f172a' }).catch(() => {});
    }

    await SplashScreen.hide().catch(() => {});

    // Handle Android hardware Back button gracefully
    App.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) {
        window.history.back();
      } else {
        App.minimizeApp().catch(() => {
          App.exitApp();
        });
      }
    });
  } catch {
    // Plugins unavailable in current environment
  }
}
