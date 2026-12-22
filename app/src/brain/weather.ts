/** Weather answer in Roman Urdu from Open-Meteo (free, no key). Default place: Skardu. */
export const SKARDU = { name: 'Skardu', lat: 35.2971, lon: 75.6333 };

const WMO: [number[], string][] = [
  [[0], 'aasman saaf, dhoop'],
  [[1, 2], 'halke baadal'],
  [[3], 'baadal chhaye hue'],
  [[45, 48], 'dhund'],
  [[51, 53, 55, 56, 57], 'boonda baandi'],
  [[61, 63, 65, 66, 67, 80, 81, 82], 'baarish'],
  [[71, 73, 75, 77, 85, 86], 'barf baari'],
  [[95, 96, 99], 'toofan aur bijli'],
];
export const describe = (code: number) => WMO.find(([c]) => c.includes(code))?.[1] ?? 'mausam';

const r = (n: number) => Math.round(n);

export async function weatherReply(
  day: 'aaj' | 'kal',
  place = SKARDU,
  fetchFn: typeof fetch = fetch,
): Promise<string> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}` +
    '&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=Asia%2FKarachi&forecast_days=2';
  try {
    const res = await fetchFn(url);
    if (!res.ok) throw new Error(String(res.status));
    const j = await res.json();
    const i = day === 'kal' ? 1 : 0;
    const max = r(j.daily.temperature_2m_max[i]);
    const min = r(j.daily.temperature_2m_min[i]);
    const sky = describe(j.daily.weather_code[i]);
    if (day === 'kal') return `Kal ${place.name} mein ${sky}, din mein ${max}°C, raat ko ${min}°C.`;
    const now = r(j.current.temperature_2m);
    return `Abhi ${place.name} mein ${now}°C hai, ${describe(j.current.weather_code)}. Aaj ${max}°C tak jayega, raat ko ${min}°C.`;
  } catch {
    return 'Mausam abhi nahi mil saka. Internet check kar ke dobara poochein.';
  }
}
