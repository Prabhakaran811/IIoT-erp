import api from "../../services/api";

export interface WorkHoliday {
  date: string;
  name: string;
}

export async function getWorkHolidays(month: string, signal: AbortSignal) {
  const { data } = await api.get<{ data: WorkHoliday[] }>("/work-calendar", {
    params: { month },
    signal,
  });
  return data.data;
}
