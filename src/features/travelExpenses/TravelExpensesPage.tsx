import { useEffect, useState, type FormEvent } from "react";
import api from "../../services/api";
import { formatMoney, getErrorMessage } from "../../utils/helpers";
import "../customers/CustomerManagement.css";
import "./TravelExpensesPage.css";

type Transfer = { amountPaise: number; date: string; reference?: string };
type Visit = {
  _id: string; destination: string; purpose: string; fromDate: string; toDate: string; projectCode?: string;
  employee: { employeeCode: string; employeeName: string } | null;
  status: "Draft" | "Submitted" | "Approved" | "Settled";
  expensePaise: number; advancePaise: number;
  expenses: { category: string; description: string; amountPaise: number; receiptReference?: string }[];
  advances: Transfer[]; settlement?: Transfer; reviewNote?: string;
};
type Action = "advance" | "approve" | "return" | "settle";
type VisitPage = { data: Visit[]; hasMore: boolean };
const money = (paise: number) => formatMoney(paise / 100);
const today = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
}).format(new Date());
const actionLabels: Record<Action, string> = {
  advance: "Record advance", approve: "Approve expenses", return: "Return for correction", settle: "Record settlement",
};
function balanceLabel(balance: number) {
  if (balance > 0) return `Company reimburses ${money(balance)}`;
  if (balance < 0) return `Employee returns ${money(-balance)}`;
  return "No money due";
}

export default function TravelExpensesPage() {
  const [keyInput, setKeyInput] = useState("");
  const [key, setKey] = useState("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<VisitPage>();
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<{ visit: Visit; action: Action }>();
  const [date, setDate] = useState("");
  const [reference, setReference] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    api.get<VisitPage>("/travel-visits", {
      headers: { "X-Travel-Admin-Key": key }, params: { page }, signal: controller.signal,
    }).then(({ data }) => {
      if (!controller.signal.aborted) setResult(data);
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setLoadError(getErrorMessage(error));
    });
    return () => controller.abort();
  }, [key, page, revision]);

  function refresh(next = page) {
    setLoadError("");
    setResult(undefined);
    setPage(next);
    setRevision((current) => current + 1);
  }
  function open(visit: Visit, action: Action) {
    setDate(today());
    setReference("");
    setAmount("");
    setNote("");
    setNotice("");
    setActionError("");
    setSelected({ visit, action });
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || busy) return;
    const { visit, action } = selected;
    const expectedBalancePaise = visit.expensePaise - visit.advancePaise;
    const endpoint = action === "approve" || action === "return" ? "review" : action;
    const payload = action === "approve" || action === "return" ? { decision: action, note }
      : action === "advance" ? { amount: amount.trim(), date, reference }
      : { date, expectedBalancePaise, reference: reference.trim() || undefined };
    setBusy(true);
    setActionError("");
    try {
      await api.post(`/travel-visits/${visit._id}/${endpoint}`, payload, { headers: { "X-Travel-Admin-Key": key } });
      setNotice("Visit ledger updated.");
      setSelected(undefined);
      refresh();
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="cm-page">
      <div className="cm-header"><div><h2>Travel Expenses</h2><p>Review employee visits, advances, and final settlements.</p></div></div>
      <div className="cm-card travel-ledger">
        <form className="travel-actions" onSubmit={(event) => {
          event.preventDefault();
          if (!keyInput.trim()) return;
          setKey(keyInput.trim());
          setKeyInput("");
          setSelected(undefined);
          setNotice("");
          refresh(1);
        }}>
          <label className="cm-field">Travel expense admin key<input type="password" value={keyInput} onChange={(event) => setKeyInput(event.target.value)} autoComplete="off" required /></label>
          <button className="cm-btn primary" disabled={!keyInput.trim() || busy}>Open ledger</button>
        </form>
        {notice && <p role="status">{notice}</p>}
        {key && !result && !loadError && <p role="status">Loading visits…</p>}
        {loadError && <div role="alert"><p>{loadError}</p><button type="button" className="cm-btn ghost" onClick={() => refresh()}>Retry</button></div>}
        {result && (
          <>
            {result.data.length === 0 && <p>No travel visits on this page.</p>}
            {result.data.map((visit) => {
              const balance = visit.expensePaise - visit.advancePaise;
              return (
                <details className="travel-ledger-visit" key={visit._id} open={selected?.visit._id === visit._id || undefined}>
                  <summary><strong>{visit.destination}</strong> · {visit.employee ? `${visit.employee.employeeName} (${visit.employee.employeeCode})` : "Employee unavailable"} · {visit.status}</summary>
                  <p>{visit.fromDate} to {visit.toDate} · {visit.purpose}</p>
                  {visit.projectCode && <p>Project: {visit.projectCode}</p>}
                  <p>Advances {money(visit.advancePaise)} · Expenses {money(visit.expensePaise)}</p>
                  {visit.status !== "Draft" && <p><strong>{visit.status === "Settled" ? "Balance cleared" : balanceLabel(balance)}</strong></p>}
                  {visit.reviewNote && <p>Review note: {visit.reviewNote}</p>}
                  {visit.expenses.length > 0 && <ul>{visit.expenses.map((expense, index) => (
                    <li key={index}>{expense.category} · {expense.description} · {money(expense.amountPaise)}{expense.receiptReference && ` · ${expense.receiptReference}`}</li>
                  ))}</ul>}
                  {visit.advances.length > 0 && <ul>{visit.advances.map((advance) => (
                    <li key={advance.reference}>Advance · {advance.date} · {money(advance.amountPaise)} · {advance.reference}</li>
                  ))}</ul>}
                  {visit.settlement && <p>Settled {visit.settlement.date} · {balanceLabel(visit.settlement.amountPaise)} {visit.settlement.reference}</p>}
                  <div className="travel-actions">
                    {(visit.status === "Draft" || visit.status === "Submitted") && <button type="button" className="cm-btn ghost" disabled={busy} onClick={() => open(visit, "advance")}>Record advance</button>}
                    {visit.status === "Submitted" && <>
                      <button type="button" className="cm-btn primary" disabled={busy} onClick={() => open(visit, "approve")}>Approve expenses</button>
                      <button type="button" className="cm-btn ghost" disabled={busy} onClick={() => open(visit, "return")}>Return for correction</button>
                    </>}
                    {visit.status === "Approved" && <button type="button" className="cm-btn primary" disabled={busy} onClick={() => open(visit, "settle")}>Record settlement</button>}
                  </div>
                  {selected?.visit._id === visit._id && (
                    <form className="travel-action-form" onSubmit={save}>
                      <h3>{actionLabels[selected.action]}</h3>
                      {selected.action === "approve" && <p>Approve the submitted total of {money(visit.expensePaise)}?</p>}
                      {selected.action === "settle" && <p>{balanceLabel(balance)}. Confirm the transfer has already happened before recording it.</p>}
                      {selected.action === "return" && <label className="cm-field">Correction note<textarea value={note} onChange={(event) => setNote(event.target.value)} required maxLength={500} /></label>}
                      {selected.action === "advance" && <label className="cm-field">Amount (INR)<input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} required maxLength={10} /></label>}
                      {(selected.action === "advance" || selected.action === "settle") && <>
                        <label className="cm-field">Payment date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label>
                        <label className="cm-field">Payment reference<input value={reference} onChange={(event) => setReference(event.target.value)} required={selected.action === "advance" || balance !== 0} maxLength={150} /></label>
                      </>}
                      {actionError && <p role="alert">{actionError}</p>}
                      <div className="travel-actions">
                        <button className="cm-btn primary" disabled={busy}>{busy ? "Saving…" : "Confirm"}</button>
                        <button className="cm-btn ghost" type="button" disabled={busy} onClick={() => setSelected(undefined)}>Cancel</button>
                      </div>
                    </form>
                  )}
                </details>
              );
            })}
            <div className="travel-actions">
              {page > 1 && <button type="button" className="cm-btn ghost" disabled={busy} onClick={() => { setSelected(undefined); refresh(page - 1); }}>Previous</button>}
              {result.hasMore && <button type="button" className="cm-btn ghost" disabled={busy} onClick={() => { setSelected(undefined); refresh(page + 1); }}>Next</button>}
              <button type="button" className="cm-btn ghost" disabled={busy} onClick={() => { setSelected(undefined); refresh(); }}>Refresh</button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
