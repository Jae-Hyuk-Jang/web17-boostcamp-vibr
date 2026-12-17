type StorageKind = 'local' | 'session';

/**
 * 브라우저 저장소(localStorage·sessionStorage)를 읽고 쓴다. 저장소를 쓸 수 없으면(쿠키를 모두 막은 브라우저,
 * 일부 사생활 보호 모드, 가득 참, 서버에서 그릴 때) 읽기는 null, 쓰기와 지우기는 아무 일도 하지 않는다.
 * 저장소 이름에 접근하는 것만으로 예외가 나는 브라우저가 있어서, 직접 부르면 앱 전체가 오류 화면이 된다.
 */
const storageOf = (kind: StorageKind): Storage => (kind === 'local' ? window.localStorage : window.sessionStorage);

export const readStorage = (kind: StorageKind, key: string): string | null => {
  try {
    return storageOf(kind).getItem(key);
  } catch {
    return null;
  }
};

/** 쓰지 못하면 이번 방문 동안만 값이 남는다 */
export const writeStorage = (kind: StorageKind, key: string, value: string) => {
  try {
    storageOf(kind).setItem(key, value);
  } catch {
    // 저장소를 쓸 수 없다
  }
};

export const removeStorage = (kind: StorageKind, key: string) => {
  try {
    storageOf(kind).removeItem(key);
  } catch {
    // 저장소를 쓸 수 없다
  }
};
