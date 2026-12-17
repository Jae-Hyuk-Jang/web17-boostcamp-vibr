/** 기본 키나 유일 키가 겹쳐 INSERT가 들어가지 못한 오류인지(MySQL ER_DUP_ENTRY) */
export const isDuplicateEntryError = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && error.code === 'ER_DUP_ENTRY';
