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

export default function ProfileInfo({ profile, loggedInUserId }: { profile: GetUserDto; loggedInUserId: string | null }) {
  const isOwner = loggedInUserId === profile.id;
  const [isEditing, setIsEditing] = useState(false);

  const { nickname, profileImgUrl, bio, followerCount, followingCount, isFollowing } = profile;

  return (
    <section className="max-w-4xl">
      <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-10 mb-2 md:mb-4">
        {/* 프로필 이미지 아바타 */}
        <div className="shrink-0 relative w-24 h-24 md:w-40 md:h-40 rounded-full overflow-hidden border-4 border-primary p-1 bg-white shadow-[3px_3px_0px_0px_#00214D]">
          <Image
            src={profileImgUrl ?? DEFAULT_IMAGES.PROFILE}
            alt={nickname}
            fill
            sizes="(min-width: 768px) 160px, 96px"
            className="object-cover rounded-full"
          />
        </div>

        {/* 사용자 정보 영역. 고치는 동안에는 폼이 이 자리를 차지한다 */}
        <div className="w-full flex-1 text-center md:text-left">
          {isEditing ? (
            <ProfileEditForm profile={profile} onClose={() => setIsEditing(false)} />
          ) : (
            <>
              <div className="flex flex-col md:flex-row items-center md:items-center mb-4 space-y-2 md:space-y-0">
                <div className="flex items-center md:mr-6 gap-2">
                  <h2 className="text-xl md:text-2xl font-black text-primary">{nickname}</h2>
                  {isOwner && (
                    <Button variant="ghost" size="icon-sm" onClick={() => setIsEditing(true)} aria-label="프로필 수정">
                      <Pencil />
                    </Button>
                  )}
                </div>
                {/* 리캡 생성/팔로우 버튼 */}
                <ProfileActionButton loggedInUserId={loggedInUserId} profileUserId={profile.id} isFollowing={isFollowing} renderIn="page" />
              </div>

              {/* 팔로우/팔로잉 사용자 정보 */}
              <FollowStats profileUserId={profile.id} followerCount={followerCount} followingCount={followingCount} />

              {/* 프로필 소개란 */}
              <div className="relative mt-4 md:mt-0 max-w-md lg:max-w-lg mx-auto md:mx-0">
                <p className="text-primary font-medium text-sm xs:text-base whitespace-pre-wrap leading-relaxed text-center md:text-justify">
                  {bio || (isOwner ? '자기소개를 입력해주세요.' : '')}
                </p>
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
    <div className="flex items-center justify-center md:justify-start space-x-6 mb-4 text-primary">
      <button onClick={handleOpenFollowerModal} title="팔로워 목록" className="flex flex-col-reverse items-center md:flex-row ">
        <span className="text-sm font-medium text-gray-1">팔로워</span>
        <span className="font-bold text-xl md:ml-2">{formatFollowCount(followerCount)}</span>
      </button>
      <button onClick={handleOpenFollowingModal} title="팔로잉 목록" className="flex flex-col-reverse items-center md:flex-row ">
        <span className="text-sm font-medium text-gray-1">팔로잉</span>
        <span className="font-bold text-xl md:ml-2">{formatFollowCount(followingCount)}</span>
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
    <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-md flex-col gap-4 text-left md:mx-0 lg:max-w-lg">
      <TextField label="닉네임" value={nickname} onChange={setNickname} error={nicknameError} autoFocus />
      <TextField label="소개" rows={4} value={bio} onChange={setBio} error={bioError} placeholder="자기소개를 입력해주세요." />
      <div className="flex justify-end gap-2">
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
