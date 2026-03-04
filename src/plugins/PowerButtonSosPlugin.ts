import { registerPlugin } from '@capacitor/core';

export interface PowerButtonSosPlugin {
    /**
     * Store emergency contacts for background access by power button SOS
     */
    setEmergencyContacts(options: { contacts: Array<{ name: string; phone: string; relationship: string }> }): Promise<{ success: boolean; count: number }>;

    /**
     * Retrieve stored emergency contacts
     */
    getEmergencyContacts(): Promise<{ contacts: Array<{ name: string; phone: string; relationship: string }> }>;

    /**
     * Enable or disable power button SOS feature
     */
    setPowerButtonSosEnabled(options: { enabled: boolean }): Promise<{ enabled: boolean }>;

    /**
     * Check if power button SOS is enabled
     */
    isPowerButtonSosEnabled(): Promise<{ enabled: boolean }>;

    /**
     * Store user name for emergency messages
     */
    setUserName(options: { name: string }): Promise<{ success: boolean }>;

    /**
     * Update last known location for emergency messages
     */
    updateLocation(options: { latitude: number; longitude: number }): Promise<{ success: boolean }>;
}

const PowerButtonSos = registerPlugin<PowerButtonSosPlugin>('PowerButtonSos', {
    web: () => import('./PowerButtonSosWeb').then(m => new m.PowerButtonSosWeb()),
});

export default PowerButtonSos;
