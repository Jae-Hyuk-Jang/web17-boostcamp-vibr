import { cursorPageOptions } from './cursorPage';

describe('cursorPageOptions', () => {
  it('첫 페이지는 커서 없이 받는다', () => {
    expect(cursorPageOptions.initialPageParam).toBeUndefined();
  });

  it('받은 페이지에 커서가 있으면 그 커서로 이어 받는다', () => {
    expect(cursorPageOptions.getNextPageParam({ items: [], nextCursor: 'c2' })).toBe('c2');
  });

  it('커서가 없으면 마지막 페이지라 멈춘다', () => {
    expect(cursorPageOptions.getNextPageParam({ items: [] })).toBeUndefined();
  });
});
