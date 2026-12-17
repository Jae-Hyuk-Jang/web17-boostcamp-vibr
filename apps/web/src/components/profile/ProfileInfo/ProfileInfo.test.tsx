import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import type { GetUserDto as Profile } from '@repo/dto';
import { NICKNAME_MAX_LENGTH } from '@repo/dto/values';

import ProfileInfo from './ProfileInfo';
import { profileKeys } from '@/queryKeys';
import { createTestQueryClient, createQueryClientWrapper } from '@/test-utils/QueryClientWrapper';

jest.mock('@/api/internal/user', () => ({
  updateProfile: jest.fn(),
}));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

jest.mock('@/api/internal/follow', () => ({
  addFollow: jest.fn(),
  removeFollow: jest.fn(),
}));

const { addFollow } = jest.requireMock('@/api/internal/follow') as { addFollow: jest.Mock };
const { updateProfile } = jest.requireMock('@/api/internal/user') as { updateProfile: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock } };

const mockProfile = (overrides: Partial<Profile> = {}): Profile => ({
  id: 'user-1',
  nickname: '닉네임',
  profileImgUrl: null,
  bio: '소개글',
  followerCount: 3,
  followingCount: 5,
  isFollowing: false,
  ...overrides,
});

const renderProfileInfo = (props: Partial<React.ComponentProps<typeof ProfileInfo>> = {}, queryClient = createTestQueryClient()) =>
  render(<ProfileInfo profile={mockProfile()} loggedInUserId="user-1" {...props} />, { wrapper: createQueryClientWrapper(queryClient) });

describe('ProfileInfo — 특성화 테스트 (profile-info-caching #198)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('내 프로필이 아니면 수정 버튼을 보여주지 않는다', () => {
    renderProfileInfo({ loggedInUserId: 'other-user' });

    expect(screen.queryByLabelText('프로필 수정')).not.toBeInTheDocument();
  });

  it('내 프로필이면 수정 버튼을 눌러 편집 모드로 들어갈 수 있다', () => {
    renderProfileInfo();

    fireEvent.click(screen.getByLabelText('프로필 수정'));

    expect(screen.getByRole('textbox', { name: '닉네임' })).toHaveValue('닉네임');
    expect(screen.getByRole('textbox', { name: '소개' })).toHaveValue('소개글');
    expect(screen.getByRole('button', { name: '저장' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '취소' })).toBeInTheDocument();
  });

  it('저장하면 updateProfile API를 호출한 뒤 profile 캐시를 갱신하고 편집 모드를 종료한다 (profile-info-caching #202)', async () => {
    // 실제 PATCH /user 응답은 갱신된 Profile 전체가 아니라 { success: true }뿐이다(apps/api UserService.updateUser 확인,
    // 브라우저 실동작 검증에서 발견) — 응답 본문이 아니라 저장을 요청한 값(variables)이 캐시에 반영돼야 한다.
    updateProfile.mockResolvedValue({ success: true });
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(profileKeys.detail('user-1'), mockProfile());

    renderProfileInfo({}, queryClient);

    fireEvent.click(screen.getByLabelText('프로필 수정'));
    fireEvent.change(screen.getByRole('textbox', { name: '닉네임' }), { target: { value: '  새 닉네임  ' } });
    fireEvent.click(screen.getByRole('button', { name: '저장' }));

    await waitFor(() => expect(updateProfile).toHaveBeenCalledWith({ nickname: '새 닉네임', bio: '소개글' }));
    await waitFor(() =>
      expect(queryClient.getQueryData(profileKeys.detail('user-1'))).toEqual(mockProfile({ nickname: '새 닉네임', bio: '소개글' })),
    );
    expect(screen.queryByRole('button', { name: '저장' })).not.toBeInTheDocument();
  });

  it('저장 실패 시 실패 문구를 한 번 띄우고 편집 상태를 유지한다 (query-client-policy #221)', async () => {
    updateProfile.mockRejectedValue(new Error('network error'));
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(profileKeys.detail('user-1'), mockProfile());

    renderProfileInfo({}, queryClient);

    fireEvent.click(screen.getByLabelText('프로필 수정'));
    fireEvent.click(screen.getByRole('button', { name: '저장' }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('프로필을 수정하지 못했습니다.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    // 실패하면 편집 상태를 닫지 않아, 입력한 값을 고쳐 다시 저장할 수 있다
    expect(screen.getByRole('button', { name: '저장' })).toBeInTheDocument();
  });

  it('취소하면 편집 모드를 종료하고 updateProfile을 호출하지 않으며, 다시 열면 원래 값으로 시작한다', () => {
    renderProfileInfo();

    fireEvent.click(screen.getByLabelText('프로필 수정'));
    fireEvent.change(screen.getByRole('textbox', { name: '닉네임' }), { target: { value: '바뀔 뻔한 이름' } });
    fireEvent.click(screen.getByRole('button', { name: '취소' }));

    expect(updateProfile).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: '저장' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('프로필 수정'));
    expect(screen.getByRole('textbox', { name: '닉네임' })).toHaveValue('닉네임');
  });

  it('닉네임이 너무 길거나 짧으면 안내를 보여 주고 저장하지 않는다', () => {
    renderProfileInfo();

    fireEvent.click(screen.getByLabelText('프로필 수정'));
    const input = screen.getByRole('textbox', { name: '닉네임' });

    fireEvent.change(input, { target: { value: '가'.repeat(NICKNAME_MAX_LENGTH + 1) } });
    expect(input).toHaveAccessibleDescription(`최대 ${NICKNAME_MAX_LENGTH}자까지 쓸 수 있습니다. 지금 ${NICKNAME_MAX_LENGTH + 1}자입니다.`);
    expect(screen.getByRole('button', { name: '저장' })).toBeDisabled();

    fireEvent.change(input, { target: { value: ' 가 ' } });
    expect(input).toHaveAccessibleDescription('2자 이상 써 주세요.');
    fireEvent.submit(input);
    expect(updateProfile).not.toHaveBeenCalled();
  });

  it('팔로우 버튼을 누르면 응답 전에 profile 캐시의 isFollowing/followerCount가 갱신된다 (profile-info-caching #203)', async () => {
    // 응답 전에 반영되는지 보려고 응답을 붙잡아 둔다
    addFollow.mockReturnValue(new Promise(() => undefined));
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(profileKeys.detail('user-1'), mockProfile({ isFollowing: false, followerCount: 3 }));

    renderProfileInfo({ loggedInUserId: 'other-user' }, queryClient);

    fireEvent.click(screen.getByTitle('팔로우'));

    await waitFor(() => expect(queryClient.getQueryData(profileKeys.detail('user-1'))).toMatchObject({ isFollowing: true, followerCount: 4 }));
    expect(addFollow).toHaveBeenCalledWith('user-1');
  });
});
