'use client';

import { useState, type FormEvent } from 'react';
import Image from 'next/image';
import { Pencil } from 'lucide-react';
import type { GetUserDto } from '@repo/dto';
import { BIO_MAX_LENGTH, NICKNAME_MAX_LENGTH, NICKNAME_MIN_LENGTH } from '@repo/dto/values';

import { DEFAULT_IMAGES } from '@/constants/defaultImages';
import { useUpdateProfile } from '@/services/cache/profile';
import { MODAL_TYPES, useModalStore } from '@/stores';
import Button from '@/ui/Button';
import TextField from '@/ui/TextField';
import { formatFollowCount } from '@/utils';
import { getLengthError } from '@/utils/textLength';
import ProfileActionButton from './ProfileActionButton';
import styles from './ProfileInfo.module.css';

export default function ProfileInfo({ profile, loggedInUserId }: { profile: GetUserDto; loggedInUserId: string | null }) {
  const isOwner = loggedInUserId === profile.id;
  const [isEditing, setIsEditing] = useState(false);

  const { nickname, profileImgUrl, bio, followerCount, followingCount, isFollowing } = profile;

  return (
    <section className={styles.info}>
      <div className={styles.row}>
        <div className={styles.avatar}>
          <Image
            src={profileImgUrl ?? DEFAULT_IMAGES.PROFILE}
            alt={nickname}
            fill
            sizes="(min-width: 768px) 160px, 96px"
            className={styles.avatarImage}
          />
        </div>

        <div className={styles.details}>
          {isEditing ? (
            <ProfileEditForm profile={profile} onClose={() => setIsEditing(false)} />
          ) : (
            <>
              <div className={styles.nameRow}>
                <div className={styles.name}>
                  <h2 className={styles.nickname}>{nickname}</h2>
                  {isOwner && (
                    <Button variant="ghost" size="icon-sm" onClick={() => setIsEditing(true)} aria-label="프로필 수정">
                      <Pencil />
                    </Button>
                  )}
                </div>
                {/* 리캡 생성/팔로우 버튼 */}
                <ProfileActionButton loggedInUserId={loggedInUserId} profileUserId={profile.id} isFollowing={isFollowing} renderIn="page" />
              </div>

              <FollowStats profileUserId={profile.id} followerCount={followerCount} followingCount={followingCount} />

              <div className={styles.bio}>
                <p className={styles.bioText}>{bio || (isOwner ? '자기소개를 입력해주세요.' : '')}</p>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

type FollowStatsProps = {
  profileUserId: string;
  followerCount: number;
  followingCount: number;
};

/** 팔로워·팔로잉 수. 누르면 그 목록을 연다 */
function FollowStats({ profileUserId, followerCount, followingCount }: FollowStatsProps) {
  const openModal = useModalStore((s) => s.openModal);
  const handleOpenFollowerModal = () => openModal(MODAL_TYPES.FOLLOWER_USER, { profileUserId });
  const handleOpenFollowingModal = () => openModal(MODAL_TYPES.FOLLOWING_USER, { profileUserId });

  return (
    <div className={styles.stats}>
      <button onClick={handleOpenFollowerModal} title="팔로워 목록" className={styles.stat}>
        <span className={styles.statLabel}>팔로워</span>
        <span className={styles.statCount}>{formatFollowCount(followerCount)}</span>
      </button>
      <button onClick={handleOpenFollowingModal} title="팔로잉 목록" className={styles.stat}>
        <span className={styles.statLabel}>팔로잉</span>
        <span className={styles.statCount}>{formatFollowCount(followingCount)}</span>
      </button>
    </div>
  );
}

type ProfileEditFormProps = {
  profile: GetUserDto;
  /** 저장했거나 취소했을 때 부른다. 이때 폼을 치운다 */
  onClose: () => void;
};

/** 닉네임과 소개를 고치는 폼. 고치기 시작할 때 그려서 늘 지금 프로필 값으로 시작한다(취소한 내용이 다음에 남지 않는다) */
function ProfileEditForm({ profile, onClose }: ProfileEditFormProps) {
  // 캐시를 고치고 다른 화면을 갱신하는 일은 훅이 한다. 실패하면 공용 오류 처리가 알리고 폼은 그대로 둔다
  const { mutate: updateProfile, isPending } = useUpdateProfile();
  const [nickname, setNickname] = useState(profile.nickname);
  const [bio, setBio] = useState(profile.bio ?? '');

  // 공백만 있는 닉네임은 보이지 않으므로 앞뒤 공백을 빼고 잰다
  const nextNickname = nickname.trim();
  const nicknameError = getLengthError(nextNickname, { min: NICKNAME_MIN_LENGTH, max: NICKNAME_MAX_LENGTH });
  const bioError = getLengthError(bio, { max: BIO_MAX_LENGTH });
  const isInvalid = Boolean(nicknameError || bioError);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isInvalid || isPending) return;
    updateProfile({ userId: profile.id, nickname: nextNickname, bio }, { onSuccess: onClose });
  };

  return (
    <form onSubmit={handleSubmit} className={styles.editForm}>
      <TextField label="닉네임" value={nickname} onChange={setNickname} error={nicknameError} autoFocus />
      <TextField label="소개" rows={4} value={bio} onChange={setBio} error={bioError} placeholder="자기소개를 입력해주세요." />
      <div className={styles.editActions}>
        <Button variant="secondary" size="sm" onClick={onClose}>
          취소
        </Button>
        <Button type="submit" size="sm" disabled={isInvalid} isLoading={isPending}>
          저장
        </Button>
      </div>
    </form>
  );
}
