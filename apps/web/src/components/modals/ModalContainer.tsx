'use client';

import { useEffect, useRef } from 'react';
import { useModalProps, useModalStore, MODAL_TYPES } from '@/stores/useModalStore';
import { ContentWriteModal } from './ContentWriteModal';
import { PostCardDetailModal } from './PostCardDetailModal';
import { LoginModal } from './LoginModal';
import { UserListModal } from './UserListModal';
import { PlaylistDetailModal } from './PlaylistDetailModal';
import { PlaylistPickerModal } from './PlaylistPickerModal';
import { PrivacyConsentModal } from './PrivacyConsentModal';

export default function ModalContainer() {
  const isOpen = useModalStore((s) => s.isOpen);
  const modalType = useModalStore((s) => s.modalType);
  const closeModal = useModalStore((s) => s.closeModal);
  const playlistDetailProps = useModalProps(MODAL_TYPES.PLAYLIST_DETAIL);
  const closeModalRef = useRef(closeModal);
  closeModalRef.current = closeModal;

  // 모달 열릴 때 히스토리 항목 추가 → 뒤로가기로 닫기 지원
  useEffect(() => {
    if (isOpen) {
      history.pushState({ vibrModal: modalType }, '');
    }
  }, [isOpen, modalType]);

  useEffect(() => {
    const onPopState = () => {
      if (useModalStore.getState().isOpen) closeModalRef.current();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && useModalStore.getState().isOpen) closeModalRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!isOpen) return null;

  return (
    <>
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
    </>
  );
}
