/* Native integration seam for future Capacitor Android builds. */
export const healthBridge = {
  async connect() {
    if (window.Capacitor?.isNativePlatform?.()) {
      // TODO: invoke a native Health Connect plugin after adding Android permissions
      // and the Samsung Health / Health Connect provider integration.
      return { connected: false, reason: 'native-provider-not-configured' };
    }
    return { connected: false, reason: 'web-pwa-no-native-health-api', message: 'Установи Android-сборку с Health Connect для синхронизации.' };
  },
  async exportWorkout(workout) { return JSON.stringify(workout, null, 2); },
  async scheduleCreatineReminder(time) {
    // TODO: Capacitor Local Notifications.schedule({ notifications: [...] })
    return { scheduled: false, time, reason: 'native-plugin-required' };
  }
};
