import { describe as sky, weatherReply } from '../src/brain/weather';

const ok = (j: unknown) => (async () => ({ ok: true, json: async () => j })) as unknown as typeof fetch;
const data = { current: { temperature_2m: 2.7, weather_code: 3 }, daily: { temperature_2m_max: [4.4, 2.0], temperature_2m_min: [-1.9, -5.1], weather_code: [3, 71] } };

describe('weatherReply', () => {
  it('answers today with the current temperature', async () => {
    expect(await weatherReply('aaj', undefined, ok(data))).toBe('Abhi Skardu mein 3°C hai, baadal chhaye hue. Aaj 4°C tak jayega, raat ko -2°C.');
  });
  it('answers tomorrow', async () => {
    expect(await weatherReply('kal', undefined, ok(data))).toBe('Kal Skardu mein barf baari, din mein 2°C, raat ko -5°C.');
  });
  it('says so when offline', async () => {
    const bad = (async () => { throw new Error('x'); }) as unknown as typeof fetch;
    expect(await weatherReply('aaj', undefined, bad)).toMatch(/nahi mil saka/);
  });
  it('maps codes', () => expect(sky(0)).toBe('aasman saaf, dhoop'));
});
