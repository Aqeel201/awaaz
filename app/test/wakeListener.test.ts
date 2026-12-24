import { COOLDOWN_MS, RESTART_MS, WakeListener, isWake } from '../src/wake/WakeListener';

const stt = (global as unknown as { __stt: any }).__stt;

beforeEach(() => {
  jest.useFakeTimers();
  stt.start.mockClear();
  stt.abort.mockClear();
});
afterEach(() => jest.useRealTimers());

describe('isWake', () => {
  it.each([
    ['hey awaaz', true],
    ['Hey Awaaz mausam batao', true],
    ['ہے آواز', true],
    ['awaaz', true],
    ['hey jugnu', false],
    ['kal ka mausam kaisa hai', false],
    ['', false],
  ])('"%s" → %s', (text, want) => {
    expect(isWake(text, 'Awaaz')).toBe(want);
  });
});

describe('WakeListener', () => {
  it('starts a continuous take in Urdu first and reports listening', async () => {
    const onState = jest.fn();
    const l = new WakeListener({ name: 'Awaaz', onWake: jest.fn(), onState, engine: stt });
    expect(await l.start()).toBe('listening');
    expect(stt.start).toHaveBeenCalledTimes(1);
    expect(stt.start.mock.calls[0][0]).toMatchObject({ lang: 'ur-PK', continuous: true, interimResults: true });
    expect(onState).toHaveBeenCalledWith('listening');
    l.stop();
    expect(onState).toHaveBeenLastCalledWith('idle');
    expect(stt.listenerCount('result')).toBe(0);
  });

  it('fires onWake once when the phrase is heard, then rests and listens again', async () => {
    const onWake = jest.fn();
    const l = new WakeListener({ name: 'Awaaz', onWake, engine: stt });
    await l.start();
    stt.emit('result', { isFinal: false, results: [{ transcript: 'kuch aur' }] });
    expect(onWake).not.toHaveBeenCalled();
    stt.emit('result', { isFinal: false, results: [{ transcript: 'hey awaaz' }] });
    stt.emit('result', { isFinal: true, results: [{ transcript: 'hey awaaz' }] });
    expect(onWake).toHaveBeenCalledTimes(1);
    expect(stt.abort).toHaveBeenCalled();
    stt.start.mockClear();
    jest.advanceTimersByTime(COOLDOWN_MS + 10);
    expect(stt.start).toHaveBeenCalledTimes(1);
    l.stop();
  });

  it('restarts a take after it ends or finds nothing', async () => {
    const l = new WakeListener({ name: 'Awaaz', onWake: jest.fn(), engine: stt });
    await l.start();
    stt.start.mockClear();
    stt.emit('end');
    jest.advanceTimersByTime(RESTART_MS * 2 + 5);
    expect(stt.start).toHaveBeenCalledTimes(1);
    stt.emit('error', { error: 'no-speech' });
    jest.advanceTimersByTime(RESTART_MS * 4 + 5);
    expect(stt.start).toHaveBeenCalledTimes(2);
    l.stop();
  });

  it('moves to the next language when one is not supported', async () => {
    const l = new WakeListener({ name: 'Awaaz', onWake: jest.fn(), engine: stt });
    await l.start();
    stt.start.mockClear();
    stt.emit('error', { error: 'language-not-supported' });
    jest.advanceTimersByTime(2000);
    expect(stt.start.mock.calls[0][0].lang).toBe('hi-IN');
    l.stop();
  });

  it('stops and reports blocked when the mic permission is gone', async () => {
    const onState = jest.fn();
    const l = new WakeListener({ name: 'Awaaz', onWake: jest.fn(), onState, engine: stt });
    await l.start();
    stt.emit('error', { error: 'not-allowed' });
    expect(onState).toHaveBeenCalledWith('blocked', 'not-allowed');
    expect(l.isRunning).toBe(false);
  });

  it('is blocked up front when the phone has no recogniser or the mic is denied', async () => {
    stt.isRecognitionAvailable.mockReturnValueOnce(false);
    const a = new WakeListener({ name: 'Awaaz', onWake: jest.fn(), onState: jest.fn(), engine: stt });
    expect(await a.start()).toBe('blocked');
    stt.getPermissionsAsync.mockResolvedValueOnce({ granted: false });
    stt.requestPermissionsAsync.mockResolvedValueOnce({ granted: false, canAskAgain: false });
    const b = new WakeListener({ name: 'Awaaz', onWake: jest.fn(), engine: stt });
    expect(await b.start()).toBe('blocked');
    expect(stt.start).not.toHaveBeenCalled();
  });
});
