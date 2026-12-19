```javascript
window.DMARCHX_CONFIG = {
  PART_DEFS: [
    { id: 'conveyor',  name: 'Konveyor Mini 2020',     desc: 'Belt PVC + Motor GA25 24V' },
    { id: 'feeder',    name: 'Rotary Pick & Place',    desc: 'Swivel Arm + Gripper DZG45' },
    { id: 'sensor_s0', name: 'Sensor Homing S0',       desc: 'Photoelectric E18-D80NK' },
    { id: 'st1_metal', name: 'Sortir Logam (ST1)',     desc: 'LJ12A3 + Pusher TN16x50 + Bak' },
    { id: 'st2_white', name: 'Sortir Putih (ST2)',     desc: 'E3X-NA11 + Pusher TN16x50 + Bak' },
    { id: 'st3_bin',   name: 'Bak Akhir (ST3)',        desc: 'Output Default Hitam / OK' },
    { id: 'tray_swap', name: 'Rotary Tray Swapper',    desc: 'Gantry Baki Penuh ↔ Kosong' },
    { id: 'panel',     name: 'Panel PLC + ESP32 IIoT', desc: 'Omron/FX3U/LS + Opto PC817' }
  ],
  INITIAL_STATS: {
    total: 0,
    metal: 0,
    white: 0,
    black: 0,
    trays: 0
  }
};
```
