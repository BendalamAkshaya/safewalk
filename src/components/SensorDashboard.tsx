import { useEffect, useRef } from 'react';
import {
    Battery,
    BatteryCharging,
    Gauge,
    Wifi,
    WifiOff,
    Activity,
    Move3D,
    Footprints,
    Sun,
    Compass,
    Zap,
    AlertTriangle,
    Signal,
} from 'lucide-react';
import { useSensors } from '@/hooks/useSensors';

// ─── Small building-block components ─────────────────────────────────────────

interface TileProps {
    icon: React.ReactNode;
    label: string;
    value: string;
    sub?: string;
    accent?: boolean;
    warn?: boolean;
    pulse?: boolean;
    className?: string;
}

const Tile = ({ icon, label, value, sub, accent, warn, pulse, className = '' }: TileProps) => (
    <div
        className={`glass-card rounded-3xl p-4 flex flex-col gap-2 border transition-all duration-300
      ${accent ? 'border-accent/30 bg-accent/5' : warn ? 'border-destructive/30 bg-destructive/5' : 'border-border/10'}
      ${pulse ? 'animate-pulse' : ''}
      ${className}`}
    >
        <div className="flex items-center justify-between">
            <div className={`p-2 rounded-xl ${accent ? 'bg-accent/20' : warn ? 'bg-destructive/20' : 'bg-primary/10'}`}>
                {icon}
            </div>
            <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">{label}</span>
        </div>
        <p className={`text-xl font-black ${accent ? 'text-accent' : warn ? 'text-destructive' : 'text-foreground'}`}>
            {value}
        </p>
        {sub && <p className="text-[10px] text-muted-foreground font-semibold">{sub}</p>}
    </div>
);

// Circular battery gauge
const BatteryGauge = ({ level, charging }: { level: number | null; charging: boolean }) => {
    const pct = level ?? 0;
    const radius = 22;
    const circ = 2 * Math.PI * radius;
    const dash = (pct / 100) * circ;

    const color =
        charging ? '#22c55e'
            : pct > 50 ? '#4ade80'
                : pct > 20 ? '#facc15'
                    : '#ef4444';

    return (
        <div className="relative flex items-center justify-center w-14 h-14">
            <svg width="56" height="56" className="-rotate-90">
                <circle cx="28" cy="28" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4" />
                <circle
                    cx="28" cy="28" r={radius} fill="none"
                    stroke={color} strokeWidth="4"
                    strokeDasharray={`${dash} ${circ}`}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dasharray 0.6s ease' }}
                />
            </svg>
            <div className="absolute flex flex-col items-center">
                {charging
                    ? <BatteryCharging className="w-4 h-4 text-green-400" />
                    : <Battery className="w-4 h-4" style={{ color }} />
                }
                <span className="text-[9px] font-black" style={{ color }}>{level ?? '--'}%</span>
            </div>
        </div>
    );
};

// Axis bar for accelerometer
const AxisBar = ({ label, value, max = 2 }: { label: string; value: number; max?: number }) => {
    const pct = Math.min(Math.abs(value) / max, 1) * 100;
    const color = Math.abs(value) > 1.5 ? '#ef4444' : Math.abs(value) > 0.8 ? '#facc15' : '#4ade80';
    return (
        <div className="flex items-center gap-2">
            <span className="text-[9px] font-black text-muted-foreground uppercase w-3">{label}</span>
            <div className="flex-1 h-2 bg-muted/30 rounded-full overflow-hidden">
                <div
                    className="h-full rounded-full transition-all duration-150"
                    style={{ width: `${pct}%`, background: color }}
                />
            </div>
            <span className="text-[10px] font-mono text-muted-foreground w-10 text-right">{value.toFixed(2)}</span>
        </div>
    );
};

// ─── Main SensorDashboard component ──────────────────────────────────────────

export const SensorDashboard = () => {
    const sensors = useSensors();
    const shakeRef = useRef(false);

    // Shake effect: flash the card red briefly
    useEffect(() => {
        if (sensors.isShaking && !shakeRef.current) {
            shakeRef.current = true;
            setTimeout(() => { shakeRef.current = false; }, 800);
        }
    }, [sensors.isShaking]);

    const accel = sensors.accelerometer;
    const gyro = sensors.gyroscope;
    const net = sensors.networkStatus;

    return (
        <div className="w-full space-y-4 pb-4">
            {/* Section Header */}
            <div className="flex items-center gap-2 px-1">
                <Activity className="w-4 h-4 text-primary" />
                <h2 className="text-xs font-black text-muted-foreground uppercase tracking-widest">Live Sensors</h2>
                <div className="flex-1 h-px bg-border/20" />
                <span className="text-[9px] text-muted-foreground font-mono">
                    {accel ? '● LIVE' : '○ IDLE'}
                </span>
            </div>

            {/* Row 1 – Battery + Network */}
            <div className="grid grid-cols-2 gap-3">
                {/* Battery card – custom layout */}
                <div className={`glass-card rounded-3xl p-4 flex flex-col gap-2 border border-border/10
          ${sensors.batteryLevel !== null && sensors.batteryLevel < 20 ? 'border-destructive/30 animate-pulse' : ''}`}
                >
                    <div className="flex items-center justify-between">
                        <BatteryGauge level={sensors.batteryLevel} charging={sensors.isCharging} />
                        <div className="text-right">
                            <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Battery</p>
                            <p className="text-lg font-black">
                                {sensors.batteryLevel !== null ? `${sensors.batteryLevel}%` : '--'}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                                {sensors.isCharging ? '⚡ Charging' : 'Discharging'}
                            </p>
                        </div>
                    </div>
                    {sensors.batteryLevel !== null && sensors.batteryLevel < 20 && (
                        <p className="text-[9px] text-destructive font-bold flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Low battery
                        </p>
                    )}
                </div>

                {/* Network */}
                <Tile
                    icon={net?.connected
                        ? <Wifi className="w-4 h-4 text-accent" />
                        : <WifiOff className="w-4 h-4 text-destructive" />}
                    label="Network"
                    value={net?.connected ? 'Online' : 'Offline'}
                    sub={net?.connectionType ?? 'Unknown'}
                    accent={net?.connected}
                    warn={!net?.connected}
                />
            </div>

            {/* Row 2 – Pressure + Altitude */}
            <div className="grid grid-cols-2 gap-3">
                <Tile
                    icon={<Gauge className="w-4 h-4 text-primary" />}
                    label="Pressure"
                    value={sensors.pressure ? `${Math.round(sensors.pressure)}` : '--'}
                    sub="hPa"
                />
                <Tile
                    icon={<Signal className="w-4 h-4 text-primary" />}
                    label="Altitude"
                    value={sensors.altitude !== null ? `${sensors.altitude}` : '--'}
                    sub="metres (approx)"
                />
            </div>

            {/* Row 3 – Steps + Light */}
            <div className="grid grid-cols-2 gap-3">
                <Tile
                    icon={<Footprints className="w-4 h-4 text-accent" />}
                    label="Steps"
                    value={sensors.stepCount.toString()}
                    sub="since session start"
                    accent={sensors.stepCount > 0}
                />
                <Tile
                    icon={<Sun className="w-4 h-4 text-yellow-400" />}
                    label="Light"
                    value={sensors.ambientLight !== null ? `${sensors.ambientLight}` : '--'}
                    sub="lux"
                />
            </div>

            {/* Accelerometer card – full width */}
            <div className={`glass-card rounded-3xl p-4 border transition-all duration-300
        ${sensors.isShaking ? 'border-destructive/50 bg-destructive/5' : 'border-border/10'}`}
            >
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <div className="p-2 rounded-xl bg-primary/10">
                            <Move3D className="w-4 h-4 text-primary" />
                        </div>
                        <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Accelerometer</span>
                    </div>
                    <div className="flex items-center gap-2">
                        {sensors.isShaking && (
                            <span className="text-[9px] text-destructive font-black animate-bounce flex items-center gap-1">
                                <Zap className="w-3 h-3" /> SHAKE
                            </span>
                        )}
                        {sensors.isMoving && !sensors.isShaking && (
                            <span className="text-[9px] text-yellow-400 font-black">MOVING</span>
                        )}
                        <span className="text-sm font-black text-foreground">
                            {accel ? `${accel.magnitude.toFixed(2)}g` : '--'}
                        </span>
                    </div>
                </div>

                {accel ? (
                    <div className="space-y-2">
                        <AxisBar label="X" value={accel.x} />
                        <AxisBar label="Y" value={accel.y} />
                        <AxisBar label="Z" value={accel.z} />
                    </div>
                ) : (
                    <p className="text-xs text-muted-foreground text-center py-2">Sensor unavailable</p>
                )}
            </div>

            {/* Gyroscope / Orientation card */}
            <div className="glass-card rounded-3xl p-4 border border-border/10">
                <div className="flex items-center gap-2 mb-3">
                    <div className="p-2 rounded-xl bg-primary/10">
                        <Compass className="w-4 h-4 text-primary" />
                    </div>
                    <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Orientation</span>
                </div>

                {gyro ? (
                    <div className="grid grid-cols-3 gap-2 text-center">
                        {[
                            { label: 'Alpha (Z)', value: gyro.alpha, unit: '°' },
                            { label: 'Beta (X)', value: gyro.beta, unit: '°' },
                            { label: 'Gamma (Y)', value: gyro.gamma, unit: '°' },
                        ].map(({ label, value, unit }) => (
                            <div key={label} className="bg-muted/20 rounded-2xl p-3">
                                <p className="text-[8px] font-black text-muted-foreground uppercase mb-1">{label}</p>
                                <p className="text-base font-black">{value.toFixed(1)}{unit}</p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-xs text-muted-foreground text-center py-2">Sensor unavailable</p>
                )}
            </div>

            {/* Motion Status Banner */}
            {(sensors.isMoving || sensors.isShaking) && (
                <div className={`glass-card rounded-3xl p-4 flex items-center gap-3 border
          ${sensors.isShaking ? 'border-destructive/40 bg-destructive/5 animate-pulse' : 'border-yellow-500/30 bg-yellow-500/5'}`}
                >
                    <div className={`p-2.5 rounded-xl ${sensors.isShaking ? 'bg-destructive/20' : 'bg-yellow-500/20'}`}>
                        <Activity className={`w-5 h-5 ${sensors.isShaking ? 'text-destructive' : 'text-yellow-400'}`} />
                    </div>
                    <div>
                        <p className={`text-sm font-black uppercase ${sensors.isShaking ? 'text-destructive' : 'text-yellow-400'}`}>
                            {sensors.isShaking ? '⚠ Impact / Shake Detected' : 'Movement Detected'}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                            {sensors.isShaking
                                ? 'High G-force event – crash detection active'
                                : 'Device is in motion'}
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
};
