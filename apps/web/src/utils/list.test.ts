import { moveItem, uniqueById } from './list';

describe('moveItem', () => {
  const items = ['a', 'b', 'c', 'd'];

  it('뒤로도 앞으로도 옮기고, 사이의 것은 한 칸씩 밀린다', () => {
    expect(moveItem(items, 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveItem(items, 3, 1)).toEqual(['a', 'd', 'b', 'c']);
    expect(items).toEqual(['a', 'b', 'c', 'd']);
  });

  it('맨 위에서 위로, 맨 아래에서 아래로처럼 없는 자리면 그대로 둔다', () => {
    expect(moveItem(items, 0, -1)).toBe(items);
    expect(moveItem(items, 3, 4)).toBe(items);
    expect(moveItem(items, 9, 0)).toBe(items);
    expect(moveItem(items, 1, 1)).toBe(items);
  });
});

describe('uniqueById', () => {
  it('같은 id는 처음 것만 남기고 순서를 지킨다', () => {
    const first = { id: '1', title: '처음' };
    const second = { id: '2', title: '둘째' };

    expect(uniqueById([first, second, { id: '1', title: '나중' }])).toEqual([first, second]);
  });
});
