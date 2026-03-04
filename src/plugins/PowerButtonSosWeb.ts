import { WebPlugin } from '@capacitor/core';
import type { PowerButtonSosPlugin } from './PowerButtonSosPlugin';

export class PowerButtonSosWeb extends WebPlugin implements PowerButtonSosPlugin {
    async setEmergencyContacts(options: { contacts: Array<{ name: string; phone: string; relationship: string }> }): Promise<{ success: boolean; count: number }> {
        console.log('PowerButtonSos.setEmergencyContacts (web stub)', options);
        // Store in localStorage for web testing
        localStorage.setItem('power_button_sos_contacts', JSON.stringify(options.contacts));
        return { success: true, count: options.contacts.length };
    }

    async getEmergencyContacts(): Promise<{ contacts: Array<{ name: string; phone: string; relationship: string }> }> {
        const stored = localStorage.getItem('power_button_sos_contacts');
        return { contacts: stored ? JSON.parse(stored) : [] };
    }

    async setPowerButtonSosEnabled(options: { enabled: boolean }): Promise<{ enabled: boolean }> {
        console.log('PowerButtonSos.setPowerButtonSosEnabled (web stub)', options);
        localStorage.setItem('power_button_sos_enabled', String(options.enabled));
        return { enabled: options.enabled };
    }

    async isPowerButtonSosEnabled(): Promise<{ enabled: boolean }> {
        const enabled = localStorage.getItem('power_button_sos_enabled') !== 'false';
        return { enabled };
    }

    async setUserName(options: { name: string }): Promise<{ success: boolean }> {
        console.log('PowerButtonSos.setUserName (web stub)', options);
        localStorage.setItem('power_button_sos_username', options.name);
        return { success: true };
    }

    async updateLocation(options: { latitude: number; longitude: number }): Promise<{ success: boolean }> {
        console.log('PowerButtonSos.updateLocation (web stub)', options);
        localStorage.setItem('power_button_sos_location', JSON.stringify(options));
        return { success: true };
    }
}
