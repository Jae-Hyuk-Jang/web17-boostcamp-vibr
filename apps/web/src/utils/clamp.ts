/** value를 min과 max 사이로 자른다 */
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** 0~1 사이로 자른다(볼륨, 비율) */
export const clamp01 = (v: number) => clamp(v, 0, 1);

/** 재생 위치를 0~곡 길이 사이로 자른다. 숫자가 아니면 0이다 */
export const clampMs = (ms: number, maxMs: number) => clamp(Number.isFinite(ms) ? ms : 0, 0, Math.max(0, maxMs));
