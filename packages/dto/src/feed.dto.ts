import { CursorPageDto } from './cursor-page.dto';
import { FeedShelfKey } from './feed.values';
import { MusicResponseDto } from './music.dto';
import { PostPlaylistDto } from './post.dto';
import { UserDto } from './user.dto';

/** 선반 카드 하나: 공개된 플레이리스트 */
export interface FeedShelfItemDto {
  /** 상세를 열 때 쓰는 반응 기록 id(좋아요·댓글이 가리키는 키) */
  reactionId: string;
  playlist: PostPlaylistDto;
  owner: UserDto;
  /** 전체 재생용 곡 목록(플레이리스트 순서) */
  musics: MusicResponseDto[];
}

/** 홈 첫 화면의 선반 하나: 첫 페이지와, 이 선반을 이어 받을 커서 */
export interface FeedShelfDto extends CursorPageDto<FeedShelfItemDto> {
  key: FeedShelfKey;
}

/** 홈 첫 화면. 보여 줄 순서대로, 비어 있는 선반은 빠진다 */
export interface FeedShelvesResponseDto {
  shelves: FeedShelfDto[];
}
