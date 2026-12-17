type Props = {
  hStyle?: string;
  /** 무엇을 불러오는지 알리는 문구. 주면 스피너 아래에 보여 주고, 스크린리더도 읽도록 상태(status)로 알린다 */
  label?: string;
};

export default function LoadingSpinner({ hStyle = 'h-full min-h-50', label }: Props) {
  return (
    <div role={label ? 'status' : undefined} className={`flex w-full flex-col items-center justify-center gap-3 ${hStyle}`}>
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-black" />
      {label && <p className="text-sm font-bold text-gray-500">{label}</p>}
    </div>
  );
}
