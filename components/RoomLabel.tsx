type RoomLabelProps = {
  number: string;
  title: string;
  tone?: 'light' | 'dark';
};

export default function RoomLabel({
  number,
  title,
  tone = 'light',
}: RoomLabelProps) {
  const colours =
    tone === 'dark'
      ? {
          number: 'text-ink/90',
          divider: 'text-ink/50',
          title: 'text-ink/80',
          rule: 'bg-ink/40',
        }
      : {
          number: 'text-ivory/90',
          divider: 'text-ivory/50',
          title: 'text-ivory/80',
          rule: 'bg-ivory/40',
        };

  return (
    <div
      data-room-label={number}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-6 z-30 flex flex-col gap-2 px-6 font-mono text-xs tracking-widest sm:top-10 sm:px-10 lg:px-16"
    >
      <div className="flex items-center gap-2 overflow-hidden">
        <span className={`inline-block ${colours.number}`}>{number}</span>
        <span className={colours.divider}>/</span>
        <span className={colours.divider}>04</span>
      </div>

      <span className="overflow-hidden">
        <span className={`inline-block uppercase ${colours.title}`}>
          {title}
        </span>
      </span>

      <span className={`h-px w-8 ${colours.rule}`} />
    </div>
  );
}
