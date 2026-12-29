import { parseRules } from '../src/brain';
import { intentToAction } from '../src/brain/toAction';
import { runRoutine, type RoutineDeps } from '../src/routines/run';
import type { ActionResult } from '../src/actions/execute';

const ok = (): ActionResult => ({ ok: true, title: 't', sub: 's', line: 'l', status: 'ok' });
const deps = (o: Partial<RoutineDeps> = {}): RoutineDeps & { run: jest.Mock } => ({
  run: jest.fn(async () => ok()),
  weather: async () => 'Abhi Skardu mein 2°C hai.',
  news: async () => 'Dawn ki taaza sarkhiyan:\n1. Headline one',
  prayer: async () => 'Agli namaz Zuhr hai.',
  enabled: async () => true,
  ...o,
}) as RoutineDeps & { run: jest.Mock };

describe('routine phrases', () => {
  it.each([
    ['Good morning Awaaz', 'subah'],
    ['subah bakhair awaaz', 'subah'],
    ['Ghar ja raha hoon', 'ghar'],
    ['class shuru', 'class'],
    ['namaz ka waqt ho gaya', 'namaz'],
  ])('%s -> %s', (text, id) => {
    expect(parseRules(text)).toMatchObject({ type: 'routine', query: id });
  });
  it('does not steal normal commands', () => {
    expect(parseRules('torch on karo')).toMatchObject({ type: 'torch' });
    expect(parseRules('ammi ko call lagao')).toMatchObject({ type: 'call' });
  });
  it('becomes a routine action without a confirm sheet', () => {
    const a = intentToAction({ type: 'routine', query: 'class', source: 'rules' }, 'class shuru');
    expect(a).toMatchObject({ kind: 'routine', routineId: 'class', confirm: null });
  });
});

describe('runRoutine', () => {
  it('subah: opens Clock, speaks weather, adds next namaz and headlines', async () => {
    const d = deps();
    const r = await runRoutine('subah', d);
    expect(d.run).toHaveBeenCalledWith(expect.objectContaining({ type: 'alarm' }));
    expect(r).toContain('Skardu mein 2°C');
    expect(r).toContain('Agli namaz Zuhr');
    expect(r).toContain('Headline one');
    expect(r).toContain('ho gaya');
  });
  it('ghar never messages by itself', async () => {
    const d = deps();
    const r = await runRoutine('ghar', d);
    expect(d.run).toHaveBeenCalledTimes(1);
    expect(d.run).toHaveBeenCalledWith(expect.objectContaining({ type: 'open_app', app: 'Maps' }));
    expect(d.run.mock.calls.some(([i]) => ['whatsapp', 'sms', 'call'].includes(i.type))).toBe(false);
    expect(r).toContain('Haan ke baad');
  });
  it('class: mute + 1 hour reminder; namaz: 20 minutes', async () => {
    const c = deps();
    await runRoutine('class', c);
    expect(c.run.mock.calls.map(([i]) => i.type)).toEqual(['volume', 'reminder']);
    expect(c.run.mock.calls[1][0].seconds).toBe(3600);
    const n = deps();
    await runRoutine('namaz', n);
    expect(n.run.mock.calls[1][0].seconds).toBe(1200);
  });
  it('a failed step is said plainly, never faked', async () => {
    const d = deps({ run: jest.fn(async () => ({ ...ok(), ok: false, sub: 'Is APK mein ye nahi' })) });
    const r = await runRoutine('class', d);
    expect(r).toContain('✗');
    expect(r).toContain('kuch steps nahi hue');
  });
  it('a switched-off routine does nothing', async () => {
    const d = deps({ enabled: async () => false });
    const r = await runRoutine('class', d);
    expect(d.run).not.toHaveBeenCalled();
    expect(r).toContain('band hai');
  });
});
