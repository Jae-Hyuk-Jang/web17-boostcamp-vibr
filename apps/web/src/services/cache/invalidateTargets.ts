import type { QueryClient, QueryKey } from '@tanstack/react-query';

/**
 * 키 목록(invalidationTargets의 항목)을 한꺼번에 무효화한다.
 * 화면에 떠 있는 쿼리를 다시 받을 때까지 기다리므로, mutation의 onSuccess에서 반환하면
 * 새 값이 반영된 뒤에 mutation이 끝난다.
 */
export const invalidateTargets = async (queryClient: QueryClient, targets: readonly QueryKey[]): Promise<void> => {
  await Promise.all(targets.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
};
