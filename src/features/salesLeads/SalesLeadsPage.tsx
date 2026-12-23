import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { salesLeadApi, type SalesLead, type SalesLeadInput, type SalesLeadPage } from "./salesLeadApi";
import { getErrorMessage } from "../../utils/helpers";
import "../customers/CustomerManagement.css";
import "./SalesLeadsPage.css";

const emptyLead: SalesLeadInput = {
  companyName: "", contactPerson: "", designation: "", phoneNumber: "", status: "",
};
const fields = [
  { name: "companyName", label: "Company name", max: 200 },
  { name: "contactPerson", label: "Contact person", max: 150 },
  { name: "designation", label: "Role / Designation", max: 150 },
  { name: "phoneNumber", label: "Phone number", max: 40 },
] as const;

export default function SalesLeadsPage() {
  const [keyInput, setKeyInput] = useState("");
  const [key, setKey] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<SalesLeadPage>();
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [editor, setEditor] = useState<{ id?: string; values: SalesLeadInput }>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    salesLeadApi.list(key, page, search, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setResult(data); })
      .catch((error: unknown) => { if (!controller.signal.aborted) setLoadError(getErrorMessage(error)); });
    return () => controller.abort();
  }, [key, page, search, revision]);

  function refresh(nextPage = page) {
    setResult(undefined);
    setLoadError("");
    setPage(nextPage);
    setRevision((value) => value + 1);
  }

  function openEditor(lead?: SalesLead) {
    setNotice("");
    setActionError("");
    setEditor(lead ? {
      id: lead._id,
      values: {
        companyName: lead.companyName, contactPerson: lead.contactPerson,
        designation: lead.designation, phoneNumber: lead.phoneNumber, status: lead.status,
      },
    } : { values: { ...emptyLead } });
  }

  function changeField(name: keyof SalesLeadInput, value: string) {
    setEditor((current) => current && { ...current, values: { ...current.values, [name]: value } });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || busy || !editor.values.companyName.trim()) return;
    setBusy(true);
    setActionError("");
    try {
      await salesLeadApi.save(key, editor.values, editor.id);
      setNotice(editor.id ? "Sales lead updated." : "Sales lead created.");
      if (!editor.id) {
        setSearch("");
        setSearchInput("");
      }
      refresh(editor.id ? page : 1);
      setEditor(undefined);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function remove(lead: SalesLead) {
    if (busy || !window.confirm(`Permanently delete the sales lead for ${lead.companyName}? This cannot be undone.`)) return;
    setBusy(true);
    setNotice("");
    setActionError("");
    try {
      await salesLeadApi.remove(key, lead._id);
      setNotice("Sales lead permanently deleted.");
      refresh(result?.data.length === 1 && page > 1 ? page - 1 : page);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const pageCount = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  return (
    <section className="cm-page">
      <header className="cm-header">
        <div><h2>Sales Leads</h2><p>Manage company contacts and sales follow-ups.</p></div>
        {result && <button className="cm-btn primary" type="button" disabled={busy} onClick={() => openEditor()}><Plus size={18} /> Add lead</button>}
      </header>
      <div className="cm-card sales-leads-card">
        <form className="sales-leads-toolbar" onSubmit={(event) => {
          event.preventDefault();
          if (!keyInput.trim()) return;
          setKey(keyInput.trim());
          setKeyInput("");
          setEditor(undefined);
          setNotice("");
          setActionError("");
          refresh(1);
        }}>
          <label className="cm-field">Company admin key
            <input type="password" value={keyInput} onChange={(event) => setKeyInput(event.target.value)} autoComplete="off" required />
          </label>
          <button className="cm-btn primary" disabled={busy || !keyInput.trim()}>Open sales leads</button>
          {key && <button className="cm-btn ghost" type="button" disabled={busy} onClick={() => {
            setKey(""); setResult(undefined); setEditor(undefined); setNotice(""); setActionError(""); setLoadError("");
          }}>Lock</button>}
        </form>
        {notice && <p role="status">{notice}</p>}
        {loadError && <div role="alert"><p>{loadError}</p><button className="cm-btn ghost" onClick={() => refresh()}>Retry</button></div>}
        {key && !result && !loadError && <p role="status">Loading sales leads…</p>}
        {actionError && !editor && <p role="alert">{actionError}</p>}
        {result && <>
          <form className="sales-leads-toolbar" onSubmit={(event) => {
            event.preventDefault();
            setSearch(searchInput.trim());
            refresh(1);
          }}>
            <label className="cm-field">Search leads
              <input value={searchInput} maxLength={200} onChange={(event) => setSearchInput(event.target.value)} placeholder="Company, contact or status" />
            </label>
            <button className="cm-btn ghost" disabled={busy}><Search size={16} /> Search</button>
            <button className="cm-btn ghost" type="button" disabled={busy} onClick={() => {
              setSearch(""); setSearchInput(""); refresh(1);
            }}>Clear</button>
            <span>{result.total} {result.total === 1 ? "lead" : "leads"}</span>
          </form>
          <div className="sales-leads-table">
            <table className="cm-table">
              <thead><tr><th>Company name</th><th>Contact person</th><th>Role / Designation</th><th>Phone number</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{result.data.map((lead) => (
                <tr key={lead._id}>
                  <td className="cm-name">{lead.companyName}</td>
                  <td>{lead.contactPerson || "—"}</td><td>{lead.designation || "—"}</td><td>{lead.phoneNumber || "—"}</td>
                  <td className="sales-lead-status">{lead.status || "—"}</td>
                  <td><div className="cm-actions">
                    <button type="button" className="cm-icon-btn" disabled={busy} onClick={() => openEditor(lead)} title="Edit lead" aria-label={`Edit ${lead.companyName}`}><Pencil size={17} /></button>
                    <button type="button" className="cm-icon-btn danger" disabled={busy} onClick={() => void remove(lead)} title="Permanently delete lead" aria-label={`Delete ${lead.companyName}`}><Trash2 size={17} /></button>
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          {!result.data.length && <p className="cm-state">{search ? "No matching sales leads." : "No sales leads yet. Add your first lead."}</p>}
          <nav className="sales-leads-toolbar" aria-label="Sales lead pages">
            <button className="cm-btn ghost" disabled={busy || page === 1} onClick={() => refresh(page - 1)}>Previous</button>
            <span>Page {page} of {pageCount}</span>
            <button className="cm-btn ghost" disabled={busy || page >= pageCount} onClick={() => refresh(page + 1)}>Next</button>
          </nav>
        </>}
      </div>
      {editor && <>
        <div className="cm-overlay" onClick={() => { if (!busy) setEditor(undefined); }} />
        <aside className="cm-drawer" role="dialog" aria-modal="true" aria-label={editor.id ? "Edit sales lead" : "Add sales lead"}>
          <header className="cm-drawer-head"><h3>{editor.id ? "Edit sales lead" : "Add sales lead"}</h3></header>
          <form className="cm-form" onSubmit={save}>
            <div className="cm-drawer-body sales-lead-inputs">
              {fields.map(({ name, label, max }) => (
                <label className="cm-field" key={name}>{label}
                  <input value={editor.values[name]} onChange={(event) => changeField(name, event.target.value)} maxLength={max}
                    type={name === "phoneNumber" ? "tel" : "text"} required={name === "companyName"} disabled={busy} />
                </label>
              ))}
              <label className="cm-field">Status / Follow-up notes
                <textarea rows={5} maxLength={2000} value={editor.values.status} disabled={busy}
                  onChange={(event) => changeField("status", event.target.value)} />
              </label>
              {actionError && <p role="alert">{actionError}</p>}
            </div>
            <footer className="cm-drawer-foot">
              <button type="button" className="cm-btn ghost" disabled={busy} onClick={() => setEditor(undefined)}>Cancel</button>
              <button className="cm-btn primary" disabled={busy || !editor.values.companyName.trim()}>{busy ? "Saving…" : "Save lead"}</button>
            </footer>
          </form>
        </aside>
      </>}
    </section>
  );
}
