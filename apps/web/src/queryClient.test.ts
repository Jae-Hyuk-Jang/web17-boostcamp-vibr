import { toast } from 'react-toastify';
import { createQueryClient, getQueryClient } from './queryClient';

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() },
}));

const runFailingMutation = async (meta?: { silent?: boolean; errorMessage?: string }) => {
  const queryClient = createQueryClient({ retry: false });
  const mutation = queryClient.getMutationCache().build(queryClient, {
    mutationFn: () => Promise.reject(new Error('fail')),
    meta,
  });
  await mutation.execute(undefined).catch(() => undefined);
};

describe('createQueryClient — mutation 실패 알림', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('meta.errorMessage가 있으면 그 문구를 한 번 보여 준다', async () => {
    await runFailingMutation({ errorMessage: '저장에 실패했습니다.' });

    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith('저장에 실패했습니다.');
  });

  it('문구가 없으면 기본 문구를 보여 준다', async () => {
    await runFailingMutation();

    expect(toast.error).toHaveBeenCalledWith('요청 처리에 실패했습니다.');
  });

  it('meta.silent면 알리지 않는다', async () => {
    await runFailingMutation({ silent: true });

    expect(toast.error).not.toHaveBeenCalled();
  });
});

describe('getQueryClient', () => {
  it('브라우저에서는 같은 QueryClient를 계속 쓴다', () => {
    expect(getQueryClient()).toBe(getQueryClient());
  });
});
