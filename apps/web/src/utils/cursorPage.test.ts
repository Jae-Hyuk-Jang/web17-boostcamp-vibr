import { cursorPageOptions } from './cursorPage';

describe('cursorPageOptions', () => {
  it('첫 페이지는 커서 없이 받는다', () => {
    expect(cursorPageOptions.initialPageParam).toBeUndefined();
  });

  it('다음 페이지가 있으면 받은 커서로 이어 받는다', () => {
    expect(cursorPageOptions.getNextPageParam({ items: [], hasNext: true, nextCursor: 'c2' })).toBe('c2');
  });

  it('다음 페이지가 없으면 커서가 와도 멈춘다(마지막 페이지에서 같은 커서를 되풀이해 받지 않게)', () => {
    expect(cursorPageOptions.getNextPageParam({ items: [], hasNext: false, nextCursor: 'c2' })).toBeUndefined();
  });
});
