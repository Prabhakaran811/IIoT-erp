import "./DocumentStatus.css";

export default function DocumentStatus({
  value, options, className, label, busy, onChange,
}: {
  value: string;
  options: readonly string[];
  className: string;
  label: string;
  busy?: boolean;
  onChange?: (status: string) => void;
}) {
  if (!onChange) {
    return <span className={className}><span className="cm-dot" />{value}</span>;
  }
  return (
    <select className={`${className} document-status-select`} aria-label={label}
      value={value} disabled={busy} onChange={(event) => onChange(event.target.value)}>
      {!options.includes(value) && <option value={value} disabled>{value}</option>}
      {options.map((status) => <option key={status}>{status}</option>)}
    </select>
  );
}
