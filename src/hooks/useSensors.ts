import { useState, useEffect, useRef } from 'react';
import { Device } from '@capacitor/device';
import { Network, ConnectionStatus } from '@capacitor/network';
import { Motion } from '@capacitor/motion';

// Try to import barometer - may not be available on all devices
let BarometerPlugin: any = null;
try {
    // Dynamic import – won't crash if plugin missing
    BarometerPlugin = require('@kevinmarques/capacitor-barometer').BarometerPlugin;
} catch (_) { }

export interface AccelerometerData {
    x: number;
    y: number;
    z: number;
    magnitude: number; // in Gs
}

export interface GyroscopeData {
    alpha: number; // rotation around z axis (degrees)
    beta: number;  // rotation around x axis (degrees)
    gamma: number; // rotation around y axis (degrees)
}

export interface SensorData {
    // Power
    batteryLevel: number | null;
    isCharging: boolean;

    // Connectivity
    networkStatus: ConnectionStatus | null;

    // Environment
    pressure: number | null;           // hPa
    altitude: number | null;           // metres (relative approximation)
    ambientLight: number | null;       // lux (Web API, not available on all browsers)

    // Motion
    accelerometer: AccelerometerData | null;
    gyroscope: GyroscopeData | null;
    stepCount: number;                 // Cumulative steps since sensor start

    // Derived state
    isMoving: boolean;                 // magnitude > MOVE_THRESHOLD
    isShaking: boolean;                // magnitude > SHAKE_THRESHOLD
}

const MOVE_THRESHOLD = 1.05;   // Gs
const SHAKE_THRESHOLD = 2.0;   // Gs
const BATTERY_POLL_MS = 30_000; // 30 s

export const useSensors = () => {
    const [sensors, setSensors] = useState<SensorData>({
        batteryLevel: null,
        isCharging: false,
        networkStatus: null,
        pressure: null,
        altitude: null,
        ambientLight: null,
        accelerometer: null,
        gyroscope: null,
        stepCount: 0,
        isMoving: false,
        isShaking: false,
    });

    // Step counter: count axis-crossings with debounce
    const stepRef = useRef({ lastMag: 0, count: 0, lastStep: 0 });

    useEffect(() => {
        // ─── Battery ─────────────────────────────────────────────────
        const fetchBattery = async () => {
            try {
                const info = await Device.getBatteryInfo();
                setSensors(prev => ({
                    ...prev,
                    batteryLevel: info.batteryLevel !== undefined ? Math.round((info.batteryLevel) * 100) : null,
                    isCharging: info.isCharging ?? false,
                }));
            } catch (e) {
                console.warn('[Sensors] Battery unavailable:', e);
            }
        };
        fetchBattery();
        const batteryTimer = setInterval(fetchBattery, BATTERY_POLL_MS);

        // ─── Network ──────────────────────────────────────────────────
        const initNetwork = async () => {
            try {
                const status = await Network.getStatus();
                setSensors(prev => ({ ...prev, networkStatus: status }));
            } catch (e) {
                console.warn('[Sensors] Network unavailable:', e);
            }
        };
        initNetwork();
        const networkListener = Network.addListener('networkStatusChange', status => {
            setSensors(prev => ({ ...prev, networkStatus: status }));
        });

        // ─── Barometer ────────────────────────────────────────────────
        if (BarometerPlugin) {
            BarometerPlugin.addListener('onPressureChange', (data: { pressure: number }) => {
                // Approx altitude via barometric formula (relative to sea-level 1013.25 hPa)
                const alt = 44330 * (1 - Math.pow(data.pressure / 1013.25, 0.1903));
                setSensors(prev => ({
                    ...prev,
                    pressure: data.pressure,
                    altitude: Math.round(alt),
                }));
            }).catch(() => console.log('[Sensors] Barometer not available'));
        }

        // ─── Accelerometer + Step counter ────────────────────────────
        let accelListener: any;
        const startAccel = async () => {
            try {
                accelListener = await Motion.addListener('accel', event => {
                    const { x, y, z } = event.accelerationIncludingGravity;
                    const magnitude = Math.sqrt(x * x + y * y + z * z) / 9.81;

                    // Simple step detection: peak-crossing
                    const sr = stepRef.current;
                    const now = Date.now();
                    if (sr.lastMag < 1.1 && magnitude > 1.2 && now - sr.lastStep > 300) {
                        sr.count++;
                        sr.lastStep = now;
                    }
                    sr.lastMag = magnitude;

                    setSensors(prev => ({
                        ...prev,
                        accelerometer: {
                            x: parseFloat(x.toFixed(3)),
                            y: parseFloat(y.toFixed(3)),
                            z: parseFloat(z.toFixed(3)),
                            magnitude: parseFloat(magnitude.toFixed(3)),
                        },
                        stepCount: sr.count,
                        isMoving: magnitude > MOVE_THRESHOLD,
                        isShaking: magnitude > SHAKE_THRESHOLD,
                    }));
                });
            } catch (e) {
                console.warn('[Sensors] Accelerometer unavailable:', e);
            }
        };
        startAccel();

        // ─── Gyroscope (Web DeviceOrientationEvent) ───────────────────
        const handleOrientation = (e: DeviceOrientationEvent) => {
            setSensors(prev => ({
                ...prev,
                gyroscope: {
                    alpha: parseFloat((e.alpha ?? 0).toFixed(1)),
                    beta: parseFloat((e.beta ?? 0).toFixed(1)),
                    gamma: parseFloat((e.gamma ?? 0).toFixed(1)),
                },
            }));
        };

        // Some browsers need permission (iOS 13+)
        if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
            (DeviceOrientationEvent as any)
                .requestPermission()
                .then((perm: string) => {
                    if (perm === 'granted') window.addEventListener('deviceorientation', handleOrientation);
                })
                .catch(() => { });
        } else {
            window.addEventListener('deviceorientation', handleOrientation);
        }

        // ─── Ambient Light (Web AmbientLightSensor API) ───────────────
        let lightSensor: any;
        if ('AmbientLightSensor' in window) {
            try {
                lightSensor = new (window as any).AmbientLightSensor();
                lightSensor.onreading = () => {
                    setSensors(prev => ({ ...prev, ambientLight: Math.round(lightSensor.illuminance) }));
                };
                lightSensor.onerror = () => { };
                lightSensor.start();
            } catch (_) { }
        }

        // ─── Cleanup ──────────────────────────────────────────────────
        return () => {
            clearInterval(batteryTimer);
            networkListener.then(h => h.remove()).catch(() => { });
            if (accelListener) accelListener.remove();
            window.removeEventListener('deviceorientation', handleOrientation);
            if (lightSensor) lightSensor.stop?.();
        };
    }, []);

    return sensors;
};
