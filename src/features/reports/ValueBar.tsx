interface ValueBarProps {
  /** Share of the longest bar, from 0 to 1 */
  share: number;
  label: string;
  color?: string;
}

/** A table-cell bar with its value at the end. Space for the value is set aside so bars stay to scale. */
export const ValueBar = ({ share, label, color = 'var(--chart-1)' }: ValueBarProps) => (
  <div className="flex items-center gap-2">
    <div
      className="h-4 shrink-0 rounded-r"
      style={{ width: `calc((100% - 3rem) * ${share})`, backgroundColor: color }}
    />
    {label}
  </div>
);
