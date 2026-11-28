export function SectionHeading({ title, count }) {
  return (
    <h2 className="mb-4 flex items-center gap-3 text-[20px] font-bold leading-[1.2] text-[#25383D] md:text-[22px]">
      {title}
      {count !== undefined && (
        <span className="rounded-full bg-[#00ACC1] px-3 py-0.5 text-sm font-medium text-white">{count}</span>
      )}
    </h2>
  );
}

export default SectionHeading;