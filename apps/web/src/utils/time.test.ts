import { formatMs, formatMsInWords } from './time';

describe('재생 시간 표기', () => {
  it('화면에는 분:초로 보여 준다', () => {
    expect(formatMs(65_000)).toBe('1:05');
    expect(formatMs(-1)).toBe('0:00');
  });

  it('스크린리더에는 분과 초를 말로 읽힌다', () => {
    expect(formatMsInWords(65_400)).toBe('1분 5초');
    expect(formatMsInWords(30_000)).toBe('30초');
    expect(formatMsInWords(-1)).toBe('0초');
  });
});
