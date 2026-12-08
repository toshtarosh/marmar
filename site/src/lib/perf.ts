/** Kuchsiz telefonlarda og'ir shisha effektini (blur) o'chirib, silliq ishlashni ta'minlaydi */
export function detectLite(): void {
  try {
    const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const weak = (n.hardwareConcurrency || 8) <= 4 && (n.deviceMemory || 8) <= 3;
    if (weak || n.connection?.saveData) document.documentElement.classList.add('lite');
  } catch { /* */ }
}
