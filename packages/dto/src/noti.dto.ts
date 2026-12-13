import { NotiRelatedType, NotiThumbnailShapeType, NotiType } from './noti.values';
import { UserDto } from './user.dto';

export class NotiResponseDto {
  id: string;
  actor: UserDto;
  type: NotiType;
  relatedId: string;
  relatedType: NotiRelatedType;
  isRead: boolean;
  createdAt: string;
  thumbnailUrl: string | null;
  thumbnailShape: NotiThumbnailShapeType;
}
