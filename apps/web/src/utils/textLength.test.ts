import { getLengthError } from './textLength';

describe('getLengthError', () => {
  it('규칙 안이면 문구가 없다', () => {
    expect(getLengthError('', { max: 10 })).toBeUndefined();
    expect(getLengthError('열글자를꽉채운문장!', { min: 2, max: 10 })).toBeUndefined();
  });

  it('너무 길면 최대 길이와 지금 길이를 알린다', () => {
    expect(getLengthError('a'.repeat(2301), { max: 2300 })).toBe('최대 2,300자까지 쓸 수 있습니다. 지금 2,301자입니다.');
  });

  it('너무 짧으면 최소 길이를 알린다', () => {
    expect(getLengthError('가', { min: 2, max: 12 })).toBe('2자 이상 써 주세요.');
  });

  it('이모지 하나를 한 자로 센다', () => {
    expect(getLengthError('😀😀', { max: 2 })).toBeUndefined();
    expect(getLengthError('😀', { min: 2, max: 12 })).toBe('2자 이상 써 주세요.');
  });
});
