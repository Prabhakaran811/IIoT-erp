import { useState } from "react";
import type { WorkHoliday } from "../workCalendarApi";
import { buildMonthGrid, isWeeklyOff, WEEKDAYS } from "../employeeLeaveTypes";
import HolidayDialog from "./HolidayDialog";

interface Props {
  year: number;
  month: number;
  holidays?: WorkHoliday[];
  error: string;
  onHolidayChange: (date: string, name: string | null) => void;
}

export default function WorkCalendar({ year, month, holidays, error, onHolidayChange }: Props) {
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");

  function onSave(name: string | null) {
    onHolidayChange(selected, name);
    setSelected("");
    setMessage(name ? "Holiday saved." : "Working day restored.");
  }

  return (
    <>
      <p>Select a date to set a holiday for the whole company. Sundays are weekly off.</p>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {!holidays && !error && <p role="status">Loading work calendar…</p>}
      {holidays && (
        <div className="lv-cal-scroll">
          <div className="lv-cal">
            {WEEKDAYS.map((day) => <div key={day} className="lv-cal-head">{day}</div>)}
            {buildMonthGrid(year, month).map((cell) => {
              const holiday = holidays.find((entry) => entry.date === cell.key);
              const off = isWeeklyOff(cell.key);
              if (!cell.inMonth) return <div key={cell.key} className="lv-cell out" />;
              return (
                <button
                  key={cell.key}
                  type="button"
                  className={`lv-cell ${off || holiday ? "off" : ""}`}
                  disabled={off}
                  aria-haspopup={off ? undefined : "dialog"}
                  onClick={() => {
                    setSelected(cell.key);
                    setMessage("");
                  }}
                >
                  <span className="lv-cell-day">{cell.day}</span>
                  <span>{holiday?.name ?? (off ? "Weekly off" : "Working day")}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {selected && (
        <HolidayDialog
          date={selected}
          existingName={holidays?.find((holiday) => holiday.date === selected)?.name}
          onClose={() => setSelected("")}
          onSave={onSave}
        />
      )}
    </>
  );
}
