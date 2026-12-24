import { BadRequestException } from '@nestjs/common';
import { isUUID } from 'class-validator';

/** 반응 기록 id(UUIDv7, 만든 순서) 커서 */
export const parsePostIdCursor = (cursor: string): string => {
  if (!isUUID(cursor, 7))
    throw new BadRequestException('잘못된 피드 커서입니다.');
  return cursor;
};
