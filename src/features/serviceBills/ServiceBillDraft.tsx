import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, Pencil, X } from "lucide-react";
import { customerApi } from "../customers/customerApi";
import type { Customer } from "../customers/customerTypes";
import { projectApi } from "../projects/projectApi";
import { getCustomerId, type Project } from "../projects/projectTypes";
import { deliveryChallanApi } from "../deliveryChallans/deliveryChallanApi";
import { refId, type DeliveryChallan } from "../deliveryChallans/deliveryChallanTypes";
import { serviceReportApi } from "../serviceReports/serviceReportApi";
import type { ServiceReport } from "../serviceReports/serviceReportTypes";
import { computeTotals } from "../invoices/invoiceTypes";
import { formatDate, formatMoney, getErrorMessage } from "../../utils/helpers";
import { serviceBillDocumentApi, type BillSummary, type SavedBill } from "./serviceBillDocumentApi";
import "../customers/CustomerManagement.css";
import "./ServiceBillDraft.css";

const units = ["Hours", "Days", "Nos", "Visit", "Lot", "Month", "Year", "Fixed"];
const blankItem = () => ({ id: crypto.randomUUID(), description: "", sac: "", quantity: "1", unit: units[0], rate: "" });
type Item = ReturnType<typeof blankItem>;
const emptyReferences = { Project: "", "Delivery challan": "", "Customer PO": "", "Service report": "" };

function ReferenceSelect({ label, value, savedLabel, options, enabled, onChange }: {
  label: string;
  value?: string | null;
  savedLabel?: string;
  options: { id: string; name: string }[];
  enabled: boolean;
  onChange: (value: string | null) => void;
}) {
  const historical = enabled && value === undefined && savedLabel;
  return (
    <label className="cm-field">{label}
      <select value={historical ? "historical" : value ?? ""} disabled={!enabled}
        onChange={(e) => onChange(e.target.value || null)}>
        <option value="">{enabled ? "None" : "Select a customer first"}</option>
        {historical && <option value="historical" disabled>{savedLabel} (saved reference)</option>}
        {value && !options.some(({ id }) => id === value) && <option value={value}>{savedLabel || "Saved reference"}</option>}
        {options.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}

export default function ServiceBillDraft() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [challans, setChallans] = useState<DeliveryChallan[]>([]);
  const [reports, setReports] = useState<ServiceReport[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [projectId, setProjectId] = useState<string | null>();
  const [challanId, setChallanId] = useState<string | null>();
  const [reportId, setReportId] = useState<string | null>();
  const [billDate, setBillDate] = useState("");
  const [terms, setTerms] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [references, setReferences] = useState(emptyReferences);
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([blankItem()]);
  const [editorOpen, setEditorOpen] = useState(false);
  const [discount, setDiscount] = useState("0");
  const [gstRate, setGstRate] = useState("0");
  const [bills, setBills] = useState<BillSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState<SavedBill | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const customerProjects = projects.filter((project) => getCustomerId(project) === customerId);
  const customerChallans = challans.filter((challan) => refId(challan.customer) === customerId);
  const customerReports = reports.filter((report) => refId(report.customer) === customerId);
  const savedReferences = customerId === current?.customer ? current.references : undefined;
  const poOptions = [...new Set([
    ...customerProjects.map((project) => project.customerPONumber?.trim()),
    ...customerChallans.map((challan) => challan.poWorkOrderReference?.trim()),
    savedReferences?.["Customer PO"],
  ].filter((po): po is string => Boolean(po)))].sort();
  const totals = computeTotals(items.map(({ quantity, rate }) => ({
    quantity: 1, rate: Math.round((Number(quantity) * Number(rate) + Number.EPSILON) * 100) / 100,
  })), discount, gstRate);

  useEffect(() => {
    let active = true;
    customerApi.getAll().then((data) => { if (active) setCustomers(data); }).catch((error: unknown) => {
      if (active) setError(getErrorMessage(error));
    });
    projectApi.getAll().then((data) => { if (active) setProjects(data); }).catch((error: unknown) => {
      if (active) setError(getErrorMessage(error));
    });
    deliveryChallanApi.getAll().then((data) => { if (active) setChallans(data); }).catch((error: unknown) => {
      if (active) setError(getErrorMessage(error));
    });
    serviceReportApi.getAll().then((data) => { if (active) setReports(data); }).catch((error: unknown) => {
      if (active) setError(getErrorMessage(error));
    });
    serviceBillDocumentApi.list().then((data) => { if (active) setBills(data); }).catch((error: unknown) => {
      if (active) setError(getErrorMessage(error));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function updateItem(id: string, key: keyof Omit<Item, "id">, value: string) {
    setItems((current) => current.map((item) => item.id === id ? { ...item, [key]: value } : item));
  }

  function loadBill(bill: SavedBill) {
    setCurrent(bill);
    setCustomerId(bill.customer);
    setProjectId(bill.project ?? undefined);
    setChallanId(bill.deliveryChallan ?? undefined);
    setReportId(bill.serviceReport ?? undefined);
    setBillDate(bill.billDate);
    setDueDate(bill.dueDate ?? "");
    setTerms(bill.terms ?? "");
    setNotes(bill.notes ?? "");
    setDiscount(String((bill.charges?.discountPaise ?? 0) / 100));
    setGstRate(String(bill.charges?.gstRate ?? 0));
    setReferences({ ...emptyReferences, ...bill.references });
    setItems(bill.items.map((item) => ({ ...item, id: crypto.randomUUID() })));
  }

  function createNew() {
    setError("");
    setCurrent(null);
    setCustomerId("");
    setProjectId(undefined);
    setChallanId(undefined);
    setReportId(undefined);
    setBillDate(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()));
    setDueDate("");
    setTerms("");
    setNotes("");
    setDiscount("0");
    setGstRate("0");
    setReferences(emptyReferences);
    setItems([blankItem()]);
    setEditorOpen(true);
  }

  async function openBill(id: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      loadBill(await serviceBillDocumentApi.get(id));
      setEditorOpen(true);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const bill = await serviceBillDocumentApi.save({
        customer: customerId, project: projectId, deliveryChallan: challanId, serviceReport: reportId,
        billDate, dueDate, terms, notes, references, discount, gstRate,
        items: items.map(({ description, sac, quantity, unit, rate }) => ({ description, sac, quantity, unit, rate })),
      }, current?._id);
      if (!bill.charges || bill.charges.discountPaise !== Math.round(Number(discount) * 100)
        || bill.charges.gstRate !== Number(gstRate)) {
        setCurrent(bill);
        setBills((list) => [bill, ...list.filter(({ _id }) => _id !== bill._id)]);
        setError("The server saved the draft without the entered Discount and GST. Restart the backend with the latest build, then save again. Your inputs are still in this form.");
        return;
      }
      navigate(`/service-bill/${bill._id}/document`);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function closeEditor() {
    if (busy) return;
    setEditorOpen(false);
    setError("");
  }

  return (
    <main className="cm-page">
      <div className="cm-header">
        <div><h2>Service Bills</h2><p>Create, manage, and download service bill drafts.</p></div>
        <button className="cm-btn primary" onClick={createNew} disabled={busy}>New service bill</button>
      </div>
      {error && !editorOpen && <p role="alert">{error}</p>}
        <div className="cm-card cm-table-wrap">
          {loading ? <p className="cm-state" role="status">Loading service bills…</p> : bills.length ? (
            <table className="cm-table">
              <thead><tr><th>Bill number</th><th>Date</th><th>Customer</th><th>Grand total</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{bills.map((bill) => <tr key={bill._id}>
                <td>{bill.number}</td><td>{formatDate(bill.billDate)}</td><td>{bill.customerSnapshot.customerLegalName}</td>
                <td>{bill.charges ? formatMoney(bill.charges.grandTotalPaise / 100) : "Pending"}</td><td>{bill.status}</td>
                <td><div className="cm-actions">
                  <Link className="cm-icon-btn" to={`/service-bill/${bill._id}/document`} target="_blank" rel="noopener"
                    title="View PDF" aria-label={`View PDF for ${bill.number}`}><Eye size={16} /></Link>
                  <button className="cm-icon-btn" disabled={busy} onClick={() => void openBill(bill._id)}
                    title="Edit" aria-label={`Edit ${bill.number}`}><Pencil size={16} /></button>
                </div></td>
              </tr>)}</tbody>
            </table>
          ) : <p className="cm-state">No service bills yet.</p>}
        </div>
      {editorOpen && (
        <>
          <div className="cm-overlay" onClick={closeEditor} />
          <form className="cm-drawer sb-editor-drawer" role="dialog" aria-modal="true"
            aria-labelledby="sb-editor-title" onSubmit={save}
            onKeyDown={(event) => { if (event.key === "Escape") closeEditor(); }}>
            <div className="cm-drawer-head">
              <h3 id="sb-editor-title">{current ? "Edit service bill" : "New service bill"}</h3>
              <button type="button" className="cm-icon-btn" aria-label="Close" onClick={closeEditor} disabled={busy}><X size={18} /></button>
            </div>
            <div className="cm-drawer-body sb-editor">
          <div className="sb-fields">
            <label className="cm-field">Bill number<input value={current?.number ?? "Assigned on save"} readOnly /></label>
            <label className="cm-field">Bill date<input type="date" value={billDate} onChange={(e) => setBillDate(e.target.value)} required /></label>
            <label className="cm-field">Customer<select value={customerId} onChange={(e) => {
              setCustomerId(e.target.value);
              setProjectId(null);
              setChallanId(null);
              setReportId(null);
              setReferences(emptyReferences);
            }} required>
              <option value="">Select customer</option>
              {current && !customers.some(({ _id }) => _id === current.customer) &&
                <option value={current.customer}>{current.customerSnapshot.customerLegalName}</option>}
              {customers.map((entry) => <option key={entry._id} value={entry._id}>{entry.customerLegalName}</option>)}
            </select></label>
            <ReferenceSelect label="Project" value={projectId} savedLabel={savedReferences?.Project}
              enabled={Boolean(customerId)}
              options={customerProjects.map((project) => ({ id: project._id, name: `${project.projectCode} - ${project.projectName}` }))}
              onChange={(id) => {
                setProjectId(id);
                const po = customerProjects.find(({ _id }) => _id === id)?.customerPONumber?.trim();
                if (po) setReferences((previous) => ({ ...previous, "Customer PO": previous["Customer PO"] || po }));
              }} />
            <ReferenceSelect label="Delivery challan" value={challanId} savedLabel={savedReferences?.["Delivery challan"]}
              enabled={Boolean(customerId)}
              options={customerChallans.map((challan) => ({ id: challan._id, name: challan.challanNumber }))}
              onChange={(id) => {
                setChallanId(id);
                const po = customerChallans.find(({ _id }) => _id === id)?.poWorkOrderReference?.trim();
                if (po) setReferences((previous) => ({ ...previous, "Customer PO": previous["Customer PO"] || po }));
              }} />
            <ReferenceSelect label="Customer PO" value={references["Customer PO"]} enabled={Boolean(customerId)}
              options={poOptions.map((po) => ({ id: po, name: po }))}
              onChange={(po) => setReferences((previous) => ({ ...previous, "Customer PO": po ?? "" }))} />
            <ReferenceSelect label="Service report" value={reportId} savedLabel={savedReferences?.["Service report"]}
              enabled={Boolean(customerId)}
              options={customerReports.map((report) => ({ id: report._id, name: report.serviceReportNumber }))}
              onChange={setReportId} />
            <label className="cm-field">Payment terms<input value={terms} onChange={(e) => setTerms(e.target.value)} /></label>
            <label className="cm-field">Due date<input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>
          </div>
          <h3>Service items</h3>
          {items.map((item, index) => (
            <fieldset className="sb-fields sb-line" key={item.id}>
              <legend>Item {index + 1}</legend>
              <label className="cm-field">Service description<input value={item.description} required onChange={(e) => updateItem(item.id, "description", e.target.value)} /></label>
              <label className="cm-field">SAC<input value={item.sac} onChange={(e) => updateItem(item.id, "sac", e.target.value)} /></label>
              <label className="cm-field">Quantity<input type="number" min="0.001" step="any" value={item.quantity} required onChange={(e) => updateItem(item.id, "quantity", e.target.value)} /></label>
              <label className="cm-field">Unit<select value={item.unit} onChange={(e) => updateItem(item.id, "unit", e.target.value)}>
                {units.map((unit) => <option key={unit}>{unit}</option>)}
              </select></label>
              <label className="cm-field">Rate (INR)<input type="number" min="0" step="0.01" value={item.rate} required onChange={(e) => updateItem(item.id, "rate", e.target.value)} /></label>
              {items.length > 1 && <button type="button" className="cm-btn ghost" onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))}>Remove item</button>}
            </fieldset>
          ))}
          <button className="cm-btn ghost" type="button" onClick={() => setItems((current) => [...current, blankItem()])}>Add service item</button>
          <div className="cm-section">Discount and GST</div>
          <div className="sb-fields">
            <label className="cm-field">Discount (INR)<input type="number" min="0" step="0.01" required
              value={discount} onChange={(e) => setDiscount(e.target.value)} /></label>
            <label className="cm-field">GST rate (%)<input type="number" min="0" max="100" step="0.01" required
              value={gstRate} onChange={(e) => setGstRate(e.target.value)} /></label>
          </div>
          <dl className="sb-editor-totals" aria-label="Estimated bill totals">
            <div><dt>Subtotal</dt><dd>{formatMoney(totals.subtotal)}</dd></div>
            <div><dt>Discount</dt><dd>{formatMoney(totals.discount)}</dd></div>
            <div><dt>Taxable amount</dt><dd>{formatMoney(totals.taxableValue)}</dd></div>
            <div><dt>CGST ({Number(gstRate) / 2}%)</dt><dd>{formatMoney(totals.cgst)}</dd></div>
            <div><dt>SGST ({Number(gstRate) / 2}%)</dt><dd>{formatMoney(totals.sgst)}</dd></div>
            <div><dt>Round off</dt><dd>{formatMoney(0)}</dd></div>
            <div><dt>Grand total (INR)</dt><dd>{formatMoney(totals.grandTotal)}</dd></div>
          </dl>
          <label className="cm-field">Terms and conditions<textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
            </div>
            <div className="cm-drawer-foot">
              {error && <p role="alert" className="sb-editor-error">{error}</p>}
              <button type="button" className="cm-btn ghost" disabled={busy} onClick={closeEditor}>Cancel</button>
              <button className="cm-btn primary" disabled={busy}>{busy ? "Saving…" : "Save and preview"}</button>
            </div>
          </form>
        </>
      )}
    </main>
  );
}
