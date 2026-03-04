import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import PowerButtonSos from '@/plugins/PowerButtonSosPlugin';
import { useEmergencyContacts } from './useEmergencyContacts';
import { Geolocation } from '@capacitor/geolocation';

/**
 * Hook to sync emergency contacts and location with native power button SOS service
 */
export const usePowerButtonSos = () => {
    const { contacts } = useEmergencyContacts();

    // Sync contacts whenever they change
    useEffect(() => {
        if (!Capacitor.isNativePlatform()) return;

        const syncContacts = async () => {
            try {
                if (contacts.length > 0) {
                    await PowerButtonSos.setEmergencyContacts({ contacts });
                    console.log(`✅ Synced ${contacts.length} contacts for power button SOS`);
                }
            } catch (error) {
                console.error('Failed to sync contacts for power button SOS:', error);
            }
        };

        syncContacts();
    }, [contacts]);

    // Update location periodically
    useEffect(() => {
        if (!Capacitor.isNativePlatform()) return;

        const updateLocation = async () => {
            try {
                const position = await Geolocation.getCurrentPosition({
                    enableHighAccuracy: false,
                    timeout: 5000,
                });

                await PowerButtonSos.updateLocation({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                });
            } catch (error) {
                console.error('Failed to update location for power button SOS:', error);
            }
        };

        // Update immediately
        updateLocation();

        // Update every 5 minutes
        const interval = setInterval(updateLocation, 5 * 60 * 1000);

        return () => clearInterval(interval);
    }, []);

    // Sync user name from localStorage
    useEffect(() => {
        if (!Capacitor.isNativePlatform()) return;

        const syncUserName = async () => {
            try {
                const userName = localStorage.getItem('guardian_user_name') || 'User';
                await PowerButtonSos.setUserName({ name: userName });
            } catch (error) {
                console.error('Failed to sync user name for power button SOS:', error);
            }
        };

        syncUserName();
    }, []);

    return {
        // Expose methods if needed
        enablePowerButtonSos: async (enabled: boolean) => {
            if (!Capacitor.isNativePlatform()) return;
            await PowerButtonSos.setPowerButtonSosEnabled({ enabled });
        },
        checkPowerButtonSosStatus: async () => {
            if (!Capacitor.isNativePlatform()) return { enabled: false };
            return await PowerButtonSos.isPowerButtonSosEnabled();
        },
    };
};
