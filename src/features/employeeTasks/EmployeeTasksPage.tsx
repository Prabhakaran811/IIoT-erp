import { useEffect, useState } from "react";
import api from "../../services/api";
import { getErrorMessage } from "../../utils/helpers";
import "../customers/CustomerManagement.css";
import "./EmployeeTasksPage.css";

const statuses = ["Pending", "In progress", "Completed"] as const;
type Status = typeof statuses[number];
type Employee = { employeeName: string; employeeCode: string };
type Task = {
  _id: string;
  title: string;
  description?: string;
  assignee: Employee | null;
  assignedBy: Employee | null;
  status: Status;
  scheduledAt?: string;
  createdAt: string;
  updatedAt: string;
};
type TaskPage = { tasks: Task[]; page: number; pageSize: number; total: number };

const dateTime = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata",
});
function formatDate(value?: string) {
  const timestamp = value ? Date.parse(value) : NaN;
  return Number.isFinite(timestamp) ? dateTime.format(timestamp) : "—";
}

function employeeLabel(employee: Employee | null) {
  return employee ? `${employee.employeeName} (${employee.employeeCode})` : "Employee unavailable";
}

export default function EmployeeTasksPage() {
  const [keyInput, setKeyInput] = useState("");
  const [taskKey, setTaskKey] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ data: TaskPage } | { error: string }>();

  useEffect(() => {
    if (!taskKey) return;
    const controller = new AbortController();
    api.get<{ data: TaskPage }>("/employee-tasks", {
      params: { page, status: status || undefined },
      headers: { "X-Employee-Task-Admin-Key": taskKey },
      signal: controller.signal,
    }).then(({ data }) => {
      if (!controller.signal.aborted) setResult({ data: data.data });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setResult({ error: getErrorMessage(error) });
    });
    return () => controller.abort();
  }, [taskKey, page, status, revision]);

  const data = result && "data" in result ? result.data : undefined;
  const error = result && "error" in result ? result.error : undefined;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <section className="cm-page">
      <header className="cm-header">
        <div>
          <h2>Employee Tasks</h2>
          <p>Review personal tasks and assignments from the attendance app.</p>
        </div>
      </header>
      <div className="cm-card employee-tasks-admin">
        <form className="employee-tasks-toolbar" onSubmit={(event) => {
          event.preventDefault();
          if (!keyInput.trim()) return;
          setTaskKey(keyInput.trim());
          setKeyInput("");
          setPage(1);
          setResult(undefined);
          setRevision((value) => value + 1);
        }}>
          <label className="cm-field">
            Employee task access key
            <input type="password" autoComplete="off" required value={keyInput}
              onChange={(event) => setKeyInput(event.target.value)} />
          </label>
          <button className="cm-btn primary" disabled={!keyInput.trim()}>View tasks</button>
        </form>
        {taskKey && <>
            <div className="employee-tasks-toolbar">
              <label>Status <select value={status} onChange={(event) => {
                setResult(undefined);
                setStatus(event.target.value);
                setPage(1);
              }}>
                <option value="">All statuses</option>
                {statuses.map((option) => <option key={option}>{option}</option>)}
              </select></label>
              <button type="button" className="cm-btn ghost" onClick={() => {
                setResult(undefined);
                setRevision((value) => value + 1);
              }}>{error ? "Retry" : "Refresh"}</button>
            </div>
            {!result && <p role="status">Loading tasks…</p>}
            {error && <p role="alert">{error}</p>}
            {data && (
              <>
                <p>{data.total} {data.total === 1 ? "task" : "tasks"}</p>
                {data.tasks.length ? (
                  <ul className="employee-tasks-list">
                    {data.tasks.map((task) => (
                      <li key={task._id}>
                        <details>
                          <summary><strong>{task.title}</strong><span>{employeeLabel(task.assignee)}</span><span className="employee-task-status" data-status={task.status}>{task.status}</span></summary>
                          {task.description && <p className="employee-task-description">{task.description}</p>}
                          <dl>
                            <div><dt>Assigned by</dt><dd>{employeeLabel(task.assignedBy)}</dd></div>
                            <div><dt>Scheduled (IST)</dt><dd>{formatDate(task.scheduledAt)}</dd></div>
                            <div><dt>Created (IST)</dt><dd>{formatDate(task.createdAt)}</dd></div>
                            <div><dt>Last updated (IST)</dt><dd>{formatDate(task.updatedAt)}</dd></div>
                          </dl>
                        </details>
                      </li>
                    ))}
                  </ul>
                ) : <p>{data.total ? "No tasks on this page." : "No tasks match this filter."}</p>}
                {(page > 1 || pages > 1) && (
                  <nav className="employee-tasks-toolbar" aria-label="Task pages">
                    <button type="button" className="cm-btn ghost" disabled={page <= 1}
                      onClick={() => { setResult(undefined); setPage(Math.min(pages, page - 1)); }}>Previous</button>
                    <span>Page {page} of {pages}</span>
                    <button type="button" className="cm-btn ghost" disabled={page >= pages}
                      onClick={() => { setResult(undefined); setPage(page + 1); }}>Next</button>
                  </nav>
                )}
              </>
            )}
        </>}
      </div>
    </section>
  );
}
