import { act, renderHook, waitFor } from '@testing-library/react';
import type { ConsentItemDto, GetRecentConsentListDto } from '@repo/dto';
import { ConsentType } from '@repo/dto/values';
import { privacyKeys } from '@/services/cache/queryKeys';
import { createQueryClientWrapper, createTestQueryClient } from '@/test-utils/QueryClientWrapper';
import { useRecentConsents, useUpdateConsents } from './privacy';

jest.mock('@/services/api/internal/privacy', () => ({
  getRecentConsents: jest.fn(),
  updatePrivacyConsent: jest.fn(),
}));

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

const api = jest.requireMock('@/services/api/internal/privacy') as { getRecentConsents: jest.Mock; updatePrivacyConsent: jest.Mock };
const { toast } = jest.requireMock('react-toastify') as { toast: { error: jest.Mock } };

const terms = (agreed: boolean): ConsentItemDto => ({ type: ConsentType.TERMS_OF_SERVICE, agreed });
const privacy = (agreed: boolean): ConsentItemDto => ({ type: ConsentType.PRIVACY_POLICY, agreed });

const cachedConsents = (queryClient: ReturnType<typeof createTestQueryClient>) =>
  queryClient.getQueryData<GetRecentConsentListDto>(privacyKeys.recentConsents())?.items;

describe('약관 동의 — 동의 내역 캐시 하나를 여러 화면이 보고, 저장하면 그 캐시를 고친다', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('동의 내역을 보는 곳이 둘이어도(로그인 직후 확인, 설정 화면) 한 번만 받아 온다', async () => {
    api.getRecentConsents.mockResolvedValue({ items: [terms(true)] });
    const wrapper = createQueryClientWrapper(createTestQueryClient());

    const gate = renderHook(() => useRecentConsents(), { wrapper });
    const view = renderHook(() => useRecentConsents(), { wrapper });

    await waitFor(() => expect(view.result.current.data).toEqual([terms(true)]));
    expect(gate.result.current.data).toEqual([terms(true)]);
    expect(api.getRecentConsents).toHaveBeenCalledTimes(1);
  });

  it('조회를 꺼 두면(로그인 전) 받아 오지 않는다', () => {
    renderHook(() => useRecentConsents(false), { wrapper: createQueryClientWrapper(createTestQueryClient()) });

    expect(api.getRecentConsents).not.toHaveBeenCalled();
  });

  it('저장하면 보낸 값을 동의 내역 캐시에 바로 넣고, 서버 값으로 다시 맞춘다', async () => {
    api.updatePrivacyConsent.mockResolvedValue(undefined);
    const queryClient = createTestQueryClient();
    queryClient.setQueryData<GetRecentConsentListDto>(privacyKeys.recentConsents(), { items: [] });
    const { result } = renderHook(useUpdateConsents, { wrapper: createQueryClientWrapper(queryClient) });

    await act(() => result.current.mutateAsync([terms(true), privacy(false)]));

    expect(api.updatePrivacyConsent).toHaveBeenCalledWith({ items: [terms(true), privacy(false)] });
    expect(cachedConsents(queryClient)).toEqual([terms(true), privacy(false)]);
    expect(queryClient.getQueryState(privacyKeys.recentConsents())?.isInvalidated).toBe(true);
  });

  it('한 약관만 저장하면 다른 약관의 내역은 그대로 둔다', async () => {
    api.updatePrivacyConsent.mockResolvedValue(undefined);
    const queryClient = createTestQueryClient();
    queryClient.setQueryData<GetRecentConsentListDto>(privacyKeys.recentConsents(), { items: [privacy(true), terms(true)] });
    const { result } = renderHook(useUpdateConsents, { wrapper: createQueryClientWrapper(queryClient) });

    await act(() => result.current.mutateAsync([terms(false)]));

    expect(cachedConsents(queryClient)).toEqual([privacy(true), terms(false)]);
  });

  it('저장이 실패하면 캐시를 그대로 두고 한 번 알린다', async () => {
    api.updatePrivacyConsent.mockRejectedValue(new Error('network'));
    const queryClient = createTestQueryClient();
    queryClient.setQueryData<GetRecentConsentListDto>(privacyKeys.recentConsents(), { items: [terms(true)] });
    const { result } = renderHook(useUpdateConsents, { wrapper: createQueryClientWrapper(queryClient) });

    await act(() => result.current.mutateAsync([terms(false)]).catch(() => undefined));

    expect(cachedConsents(queryClient)).toEqual([terms(true)]);
    expect(queryClient.getQueryState(privacyKeys.recentConsents())?.isInvalidated).toBe(false);
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith('동의 실패, 다시 시도해주세요');
  });
});
