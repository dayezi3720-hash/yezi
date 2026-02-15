export function createHUD() {
  const timestampEl = document.getElementById('timestamp');
  const batteryEl = document.getElementById('battery');

  let battery = 73;
  let lastBatteryUpdate = 0;

  function update(elapsed, isScanning) {
    // Update timestamp (simulated recording time)
    if (timestampEl) {
      const baseTime = new Date(2024, 2, 15, 2, 47, 33);
      baseTime.setSeconds(baseTime.getSeconds() + Math.floor(elapsed));
      const y = baseTime.getFullYear();
      const mo = String(baseTime.getMonth() + 1).padStart(2, '0');
      const d = String(baseTime.getDate()).padStart(2, '0');
      const h = String(baseTime.getHours()).padStart(2, '0');
      const mi = String(baseTime.getMinutes()).padStart(2, '0');
      const s = String(baseTime.getSeconds()).padStart(2, '0');
      timestampEl.textContent = `${y}-${mo}-${d} ${h}:${mi}:${s}`;
    }

    // Battery drain
    if (elapsed - lastBatteryUpdate > 30) {
      lastBatteryUpdate = elapsed;
      battery = Math.max(0, battery - 1);
    }

    // Extra drain while scanning
    if (isScanning && elapsed - lastBatteryUpdate > 5) {
      lastBatteryUpdate = elapsed;
      battery = Math.max(0, battery - 1);
    }

    if (batteryEl) {
      batteryEl.textContent = `BAT: ${battery}%`;
      if (battery < 20) {
        batteryEl.style.color = '#ff3333';
      } else if (battery < 40) {
        batteryEl.style.color = '#ffaa00';
      }
    }
  }

  return { update };
}
