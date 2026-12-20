'use client';

import { useState, type FormEvent } from 'react';
import type { GetUserDto as Profile } from '@repo/dto';
import { BIO_MAX_LENGTH, NICKNAME_MAX_LENGTH, NICKNAME_MIN_LENGTH } from '@repo/dto/values';

import { useUpdateProfile } from '@/services/cache/profile';
import Button from '@/ui/Button';
import TextField from '@/ui/TextField';
import { getLengthError } from '@/utils/textLength';

type Props = {
  profile: Profile;
  /** 저장했거나 취소했을 때 부른다. 이때 폼을 치운다 */
  onClose: () => void;
};

/** 닉네임과 소개를 고치는 폼. 고치기 시작할 때 그려서 늘 지금 프로필 값으로 시작한다(취소한 내용이 다음에 남지 않는다) */
export default function ProfileEditForm({ profile, onClose }: Props) {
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
