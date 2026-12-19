import { levenshtein, matchWakePhrase, similarity, skeleton, toLatin } from '../src/voice/wakeMatch';

describe('toLatin', () => {
  it('turns Urdu and Devanagari into rough Latin', () => {
    expect(toLatin('ہے جگنو')).toBe('he jgno');
    expect(toLatin('हे जुगनू')).toBe('he jugnu');
    expect(toLatin('Hey, AWAAZ!')).toBe('hey awaaz');
  });
});

describe('skeleton / similarity', () => {
  it('drops vowels and weak letters so scripts compare', () => {
    expect(skeleton('jugnu')).toBe(skeleton('jgno'));
    expect(skeleton('saathi')).toBe('st');
    expect(levenshtein('kitten', 'sitting')).toBe(3);
    expect(similarity('abc', 'abc')).toBe(1);
  });
});

describe('matchWakePhrase', () => {
  const yes: [string, string][] = [
    ['hey jugnu', 'Jugnu'],
    ['ہے جگنو', 'Jugnu'],
    ['हे जुगनू', 'Jugnu'],
    ['hey awaaz', 'Awaaz'],
    ['ہے آواز', 'Awaaz'],
    ['hey awaz', 'Awaaz'],
    ['ہے نور', 'Noor'],
    ['hey noor', 'Noor'],
    ['ہے ساتھی', 'Saathi'],
    ['hey sher', 'Sher'],
    ['ہیلو شیر', 'Sher'],
    ['hey ali bhai', 'Ali Bhai'],
  ];
  it.each(yes)('"%s" counts for %s', (heard, name) => {
    expect(matchWakePhrase(heard, name).matched).toBe(true);
  });

  const no: [string, string][] = [
    ['aaj mausam kaisa hai', 'Jugnu'],
    ['hello', 'Awaaz'],
    ['', 'Noor'],
    ['ammi ko call karo', 'Saathi'],
  ];
  it.each(no)('"%s" does not count for %s', (heard, name) => {
    expect(matchWakePhrase(heard, name).matched).toBe(false);
  });

  it('reports whether "hey" came before the name', () => {
    expect(matchWakePhrase('hey jugnu', 'Jugnu').heardHey).toBe(true);
    expect(matchWakePhrase('jugnu', 'Jugnu')).toMatchObject({ matched: true, heardHey: false });
  });
});
