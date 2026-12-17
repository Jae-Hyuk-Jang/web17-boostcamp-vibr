type LengthRule = {
  /** 이보다 짧으면 안 된다(기본 0) */
  min?: number;
  max: number;
};

/**
 * 글의 길이가 규칙을 벗어났을 때 보여 줄 문구. 맞으면 undefined다.
 * 입력칸(TextField의 error)이 이 문구를 보여 주고, 저장 버튼은 문구가 있으면 막는다. 둘이 같은 값을 써서 어긋나지 않는다.
 * 글자는 이모지 하나를 한 자로 센다(DB가 세는 방식과 같다).
 */
export const getLengthError = (text: string, { min = 0, max }: LengthRule): string | undefined => {
  const length = Array.from(text).length;
  if (length > max) return `최대 ${max.toLocaleString()}자까지 쓸 수 있습니다. 지금 ${length.toLocaleString()}자입니다.`;
  if (length < min) return `${min}자 이상 써 주세요.`;
  return undefined;
};
