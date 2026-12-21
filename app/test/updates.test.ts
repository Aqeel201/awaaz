import { PHASE_TEXT, checkAndApplyUpdate, type UpdatesApi } from '../src/updates/updates';

const api = (over: Partial<UpdatesApi> = {}): UpdatesApi => ({
  isEnabled: true,
  checkForUpdateAsync: jest.fn(async () => ({ isAvailable: false })),
  fetchUpdateAsync: jest.fn(async () => ({ isNew: true })),
  reloadAsync: jest.fn(async () => undefined),
  ...over,
});

it('says up to date when nothing is new', async () => {
  const phases: string[] = [];
  const a = api();
  expect(await checkAndApplyUpdate(s => phases.push(s.phase), a)).toBe('uptodate');
  expect(phases).toEqual(['checking', 'uptodate']);
  expect(a.fetchUpdateAsync).not.toHaveBeenCalled();
});

it('downloads and reloads a new update', async () => {
  const phases: string[] = [];
  const a = api({ checkForUpdateAsync: jest.fn(async () => ({ isAvailable: true })) });
  expect(await checkAndApplyUpdate(s => phases.push(s.phase), a)).toBe('ready');
  expect(phases).toEqual(['checking', 'downloading', 'ready']);
  expect(a.reloadAsync).toHaveBeenCalled();
});

it('reports errors and dev builds', async () => {
  const states: { phase: string; error?: string }[] = [];
  const a = api({ checkForUpdateAsync: jest.fn(async () => Promise.reject(new Error('offline'))) });
  expect(await checkAndApplyUpdate(s => states.push(s), a)).toBe('error');
  expect(states.at(-1)).toEqual({ phase: 'error', error: 'offline' });
  expect(await checkAndApplyUpdate(() => undefined, api({ isEnabled: false }))).toBe('disabled');
});

it('has Roman Urdu text for each state', () => {
  expect(PHASE_TEXT.checking).toMatch(/dhoond raha hai/);
  expect(PHASE_TEXT.downloading).toMatch(/Naya update mil gaya/);
  expect(PHASE_TEXT.uptodate).toMatch(/up to date hai/);
  expect(PHASE_TEXT.error).toMatch(/nahi ho saka/);
});

it('about text carries the first OTA marker', () => {
  const { ABOUT_TEXT } = jest.requireActual('../src/updates/updates');
  expect(ABOUT_TEXT).toMatch(/OTA update #4/);
});
