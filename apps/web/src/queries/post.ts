'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { PostResponseDto as Post } from '@repo/dto';
import { createPost, deletePost, updatePost } from '@/api/internal/post';
import { invalidationTargets, playlistKeys, postKeys } from '@/queryKeys';
import { invalidateTargets } from '@/utils/invalidateTargets';

/*
 * 게시글(공개된 플레이리스트의 반응 기록)을 바꾸는 훅. 화면은 이 파일의 훅을 쓰고 게시글 쓰기 API를 직접 부르지 않는다.
 * 게시글 API는 실제로는 연결된 플레이리스트를 바꾼다(글쓰기 = 공개 플레이리스트 만들기, 삭제 = 비공개 전환,
 * 본문 수정 = 소개 글 수정). 그래서 갱신 범위는 플레이리스트가 바뀌었을 때(invalidationTargets.playlistChanged)와
 * 같고, 연결된 플레이리스트의 상세도 함께 갱신한다.
 * 실패 알림은 공용 오류 처리(queryClient.ts)가 meta.errorMessage로 한 번 띄운다.
 */

/** 플레이리스트가 바뀌었을 때의 갱신 범위에, 연결된 플레이리스트의 상세를 더한다 */
const targetsOfLinkedPlaylist = (playlistId: string) => [...invalidationTargets.playlistChanged(), playlistKeys.detail(playlistId)];

/** 글쓰기. 서버가 공개 플레이리스트와 반응 기록을 함께 만든다 */
export const useCreatePost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) => createPost(formData),
    meta: { errorMessage: '게시글을 등록하지 못했습니다.' },
    onSuccess: () => invalidateTargets(queryClient, invalidationTargets.playlistChanged()),
  });
};

/**
 * 게시글 삭제. 서버는 연결된 플레이리스트를 비공개로 바꾸고 데이터는 남긴다.
 * 그래서 피드와 프로필에서는 빠지고, 보관함에는 비공개 플레이리스트로 남는다.
 */
export const useDeletePost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ postId }: { postId: string; playlistId: string }) => deletePost(postId),
    meta: { errorMessage: '게시글을 삭제하지 못했습니다.' },
    onSuccess: (_data, { playlistId }) => invalidateTargets(queryClient, targetsOfLinkedPlaylist(playlistId)),
  });
};

/** 게시글 본문 수정. 서버는 연결된 플레이리스트의 소개 글을 고친다 */
export const useUpdatePostContent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ postId, content }: { postId: string; playlistId: string; content: string }) => updatePost(postId, { content }),
    meta: { errorMessage: '게시글을 수정하지 못했습니다.' },
    onSuccess: async (_data, { postId, playlistId, content }) => {
      // 목록에서 넘겨받은 값으로 연 상세는 조회를 꺼 두어 다시 받지 않으므로, 본문은 캐시에 직접 반영한다
      queryClient.setQueryData<Post>(postKeys.detail(postId), (prev) => (prev ? { ...prev, content } : prev));
      await invalidateTargets(queryClient, targetsOfLinkedPlaylist(playlistId));
    },
  });
};
