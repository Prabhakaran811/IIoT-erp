import { useEffect, useRef, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import api from "../../../services/api";
import { getErrorMessage } from "../../../utils/helpers";

interface Props {
  date: string;
  existingName?: string;
  onSave: (name: string | null) => void;
  onClose: () => void;
}

export default function HolidayDialog({ date, existingName, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(existingName ?? "");
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  async function save(remove: boolean) {
    const holidayName = name.trim();
    const adminKey = key.trim();
    if (saving || !adminKey || (!remove && !holidayName)) return;
    setSaving(true);
    setError("");
    const path = `/work-calendar/holidays/${date}`;
    const config = { headers: { "X-Calendar-Admin-Key": adminKey } };
    try {
      if (remove) await api.delete(path, config);
      else await api.put(path, { name: holidayName }, config);
      onSave(remove ? null : holidayName);
    } catch (err) {
      setError(isAxiosError(err) && err.response?.status === 403
        ? "Calendar admin key did not match. Paste only the value after WORK_CALENDAR_ADMIN_KEY=."
        : getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(false);
  }

  return (
    <dialog
      ref={dialog}
      className="lv-holiday-dialog"
      aria-labelledby="holiday-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!saving) onClose();
      }}
    >
      <form onSubmit={submit}>
        <h3 id="holiday-dialog-title">Set company holiday</h3>
        <p><time dateTime={date}>{date}</time></p>
        <div className="cm-field">
          <label htmlFor="holiday-name">Holiday name</label>
          <input id="holiday-name" required maxLength={100} disabled={saving}
            value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="cm-field">
          <label htmlFor="holiday-admin-key">Calendar admin key</label>
          <input id="holiday-admin-key" type="password" required disabled={saving}
            value={key} onChange={(event) => setKey(event.target.value)} />
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="lv-filters">
          <button type="button" className="cm-btn ghost" disabled={saving} onClick={onClose}>Cancel</button>
          {existingName && (
            <button type="button" className="cm-btn ghost" disabled={saving || !key.trim()} onClick={() => void save(true)}>
              Restore working day
            </button>
          )}
          <button className="cm-btn primary" disabled={saving || !name.trim() || !key.trim()}>
            {saving ? "Saving…" : "Save holiday"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
