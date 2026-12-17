'use client';

import { lazy, Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { useModalProps, useModalStore, MODAL_TYPES } from '@/stores/useModalStore';
import ErrorScreen from '@/components/ui/ErrorScreen';
import ModalShell from '@/components/ui/ModalShell';

// 모달은 열 때 받는다. 처음부터 받으면 모든 화면의 첫 JS가 약 30KB(gzip) 늘어난다
const ContentWriteModal = lazy(() => import('./ContentWriteModal').then((m) => ({ default: m.ContentWriteModal })));
const PostCardDetailModal = lazy(() => import('./PostCardDetailModal').then((m) => ({ default: m.PostCardDetailModal })));
const LikedUsersModal = lazy(() => import('./LikedUsersModal').then((m) => ({ default: m.LikedUsersModal })));
const LoginModal = lazy(() => import('./LoginModal').then((m) => ({ default: m.LoginModal })));
const UserListModal = lazy(() => import('./UserListModal').then((m) => ({ default: m.UserListModal })));
const PlaylistDetailModal = lazy(() => import('./PlaylistDetailModal').then((m) => ({ default: m.PlaylistDetailModal })));
const PlaylistPickerModal = lazy(() => import('./PlaylistPickerModal').then((m) => ({ default: m.PlaylistPickerModal })));
const PrivacyConsentModal = lazy(() => import('./PrivacyConsentModal').then((m) => ({ default: m.PrivacyConsentModal })));

export default function ModalContainer() {
  const isOpen = useModalStore((s) => s.isOpen);
  const modalType = useModalStore((s) => s.modalType);
  const closeModal = useModalStore((s) => s.closeModal);
  const modalProps = useModalStore((s) => s.modalProps);
  const playlistDetailProps = useModalProps(MODAL_TYPES.PLAYLIST_DETAIL);

  if (!isOpen) return null;

  // 모달은 루트 레이아웃에 붙어 있어 app/error.tsx가 받지 못한다. 오류가 나면 닫을 수 있는 틀 안에 오류 화면을 그리고,
  // 다른 모달을 열면(종류나 넘긴 값이 바뀌면) 오류 상태를 비운다
  return (
    <ErrorBoundary
      resetKeys={[modalType, modalProps]}
      fallbackRender={({ error, resetErrorBoundary }) => (
        <ModalShell onClose={closeModal} title="오류" size="sm">
          <ErrorScreen error={error} reset={resetErrorBoundary} />
        </ModalShell>
      )}
    >
      <Suspense>
        {/* 1. 컨텐츠 작성 모달 */}
        {modalType === MODAL_TYPES.WRITE && <ContentWriteModal />}

        {/* 2. 로그인 모달 */}
        {modalType === MODAL_TYPES.LOGIN && <LoginModal />}

        {/* 3. 포스트 상세 모달 */}
        {modalType === MODAL_TYPES.POST_DETAIL && <PostCardDetailModal />}

        {/* 4. 팔로워 사용자 목록 모달 */}
        {modalType === MODAL_TYPES.FOLLOWER_USER && <UserListModal type="follower" />}

        {/* 5. 팔로잉 사용자 목록 모달 */}
        {modalType === MODAL_TYPES.FOLLOWING_USER && <UserListModal type="following" />}

        {/* 6. 플레이리스트 상세 모달 */}
        {playlistDetailProps && <PlaylistDetailModal playlistId={playlistDetailProps.playlistId} />}

        {/* 7. 보관함 저장(플레이리스트 선택) 모달 */}
        {modalType === MODAL_TYPES.PLAYLIST_PICKER && <PlaylistPickerModal />}

        {/* 8. 개인정보수집동의 모달 */}
        {modalType === MODAL_TYPES.PRIVACY_CONCENT && <PrivacyConsentModal />}

        {/* 9. 좋아요한 사람 목록 모달 */}
        {modalType === MODAL_TYPES.LIKED_USERS && <LikedUsersModal />}
      </Suspense>
    </ErrorBoundary>
  );
}
