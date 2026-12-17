const hasErrorCode = (error: unknown, code: string): boolean =>
  error instanceof Error && 'code' in error && error.code === code;

/** 기본 키나 유일 키가 겹쳐 INSERT가 들어가지 못한 오류인지(MySQL ER_DUP_ENTRY) */
export const isDuplicateEntryError = (error: unknown): boolean =>
  hasErrorCode(error, 'ER_DUP_ENTRY');

/** 가리키는 행이 없어(없는 게시글·사용자) 외래 키가 INSERT를 막은 오류인지(MySQL ER_NO_REFERENCED_ROW_2) */
export const isMissingReferenceError = (error: unknown): boolean =>
  hasErrorCode(error, 'ER_NO_REFERENCED_ROW_2');
