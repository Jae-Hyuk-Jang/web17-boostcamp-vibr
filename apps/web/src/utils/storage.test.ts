import { readStorage, removeStorage, writeStorage } from './storage';

describe('브라우저 저장소', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('저장소마다 따로 읽고 쓰고 지운다', () => {
    writeStorage('local', 'k', '1');
    writeStorage('session', 'k', '2');

    expect(readStorage('local', 'k')).toBe('1');
    expect(readStorage('session', 'k')).toBe('2');

    removeStorage('session', 'k');
    expect(readStorage('session', 'k')).toBeNull();
    expect(readStorage('local', 'k')).toBe('1');
  });

  it('브라우저가 저장소를 막아도 예외를 내지 않는다(읽기는 null)', () => {
    const denied = () => {
      throw new DOMException('Access is denied for this document.', 'SecurityError');
    };
    jest.spyOn(window, 'localStorage', 'get').mockImplementation(denied);
    jest.spyOn(window, 'sessionStorage', 'get').mockImplementation(denied);

    expect(readStorage('local', 'k')).toBeNull();
    expect(() => writeStorage('session', 'k', 'v')).not.toThrow();
    expect(() => removeStorage('local', 'k')).not.toThrow();
  });
});
