import { useEffect, useState, type FormEvent } from "react";
import { Package, Pencil, Plus } from "lucide-react";
import api from "../../services/api";
import { getErrorMessage } from "../../utils/helpers";
import "../customers/CustomerManagement.css";
import "./InventoryPage.css";

type ItemInput = { sku: string; name: string; category: "Product" | "Material"; unit: string };
type Item = ItemInput & { _id: string; stockMilli: number };
type Employee = { _id: string; employeeName: string; employeeCode: string; employmentStatus: string };
type MovementType = "Receipt" | "Issue" | "Return";
type Movement = {
  _id: string; item: Item | null; employee?: Employee | null; type: MovementType;
  quantityMilli: number; stockAfterMilli: number; source: string; note: string; createdAt: string;
};
type History = { data: Movement[]; hasMore: boolean };
type Holding = { _id: { employee: string; item: string }; employee: string; employeeCode?: string; item: string; sku?: string; unit?: string; quantityMilli: number };
type MovementInput = { itemId: string; employeeId: string; type: MovementType; quantity: string; note: string; requestId: string };
const emptyItem: ItemInput = { sku: "", name: "", category: "Material", unit: "pcs" };
const quantity = (value: number) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 }).format(value / 1000);
const timestamp = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default function InventoryPage() {
  const [items, setItems] = useState<Item[]>();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [history, setHistory] = useState<History>();
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<{ id?: string; values: ItemInput }>();
  const [movement, setMovement] = useState<MovementInput>();

  useEffect(() => {
    const controller = new AbortController();
    const config = { signal: controller.signal };
    Promise.all([
      api.get<{ data: Item[] }>("/inventory/items", config),
      api.get<{ data: Employee[] }>("/inventory/employees", config),
      api.get<History>("/inventory/movements", { ...config, params: { page } }),
      api.get<{ data: Holding[] }>("/inventory/holdings", config),
    ]).then(([stock, people, log, outstanding]) => {
      if (controller.signal.aborted) return;
      setItems(stock.data.data);
      setEmployees(people.data.data);
      setHistory(log.data);
      setHoldings(outstanding.data.data);
    }).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(getErrorMessage(reason));
    });
    return () => controller.abort();
  }, [page, revision]);

  function refresh(nextPage = 1) {
    setError("");
    setItems(undefined);
    setHistory(undefined);
    setPage(nextPage);
    setRevision((value) => value + 1);
  }
  function openItem(item?: Item) {
    setError("");
    setNotice("");
    setMovement(undefined);
    setEditor(item ? { id: item._id, values: { sku: item.sku, name: item.name, category: item.category, unit: item.unit } } : { values: { ...emptyItem } });
  }
  function openMovement(item: Item, type: MovementType) {
    setError("");
    setNotice("");
    setEditor(undefined);
    setMovement({ itemId: item._id, employeeId: "", type, quantity: "", note: "", requestId: crypto.randomUUID() });
  }
  function updateMovement(values: Partial<MovementInput>) {
    setMovement((current) => current && ({ ...current, ...values, requestId: crypto.randomUUID() }));
  }
  async function saveItem(event: FormEvent) {
    event.preventDefault();
    if (!editor || busy) return;
    setBusy(true);
    setError("");
    try {
      if (editor.id) {
        const { sku, name, category } = editor.values;
        await api.put(`/inventory/items/${editor.id}`, { sku, name, category });
      } else await api.post("/inventory/items", editor.values);
      setEditor(undefined);
      setNotice("Inventory item saved.");
      refresh();
    } catch (reason) { setError(getErrorMessage(reason)); }
    finally { setBusy(false); }
  }
  async function saveMovement(event: FormEvent) {
    event.preventDefault();
    if (!movement || busy) return;
    setBusy(true);
    setError("");
    try {
      await api.post("/inventory/movements", {
        ...movement, employeeId: movement.type === "Receipt" ? undefined : movement.employeeId,
      });
      setMovement(undefined);
      setNotice("Stock transaction recorded.");
      refresh();
    } catch (reason) { setError(getErrorMessage(reason)); }
    finally { setBusy(false); }
  }
  const visible = items?.filter((item) => [item.sku, item.name, item.category].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const selectedItem = items?.find((item) => item._id === movement?.itemId);

  return (
    <section className="cm-page">
      <header className="cm-header">
        <div><h2>Inventory Management</h2><p>Manage products, materials, stock and employee transactions.</p></div>
        {items && <button className="cm-btn primary" disabled={busy} onClick={() => openItem()}><Plus size={18} /> Add item</button>}
      </header>
      <div className="cm-card inventory-card">
        {error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        {!items && !error && <p role="status">Loading inventory…</p>}
        {!items && error && <button className="cm-btn ghost" onClick={() => refresh(page)}>Retry</button>}
        {items && <>
          <div className="inventory-toolbar">
            <label className="cm-field">Search stock<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="SKU, name or category" /></label>
            <span><Package size={18} /> {items.length} items</span>
            <button className="cm-btn ghost" disabled={busy} onClick={() => { setEditor(undefined); setMovement(undefined); refresh(page); }}>Refresh</button>
          </div>
          {editor && <form className="inventory-form" onSubmit={saveItem}>
            <h3>{editor.id ? "Edit item" : "Add item"}</h3>
            <div className="cm-grid">
              {(["sku", "name", "unit"] as const).map((field) => <label className="cm-field" key={field}>{field === "sku" ? "SKU / Item code" : field === "name" ? "Item name" : "Unit"}
                <input required maxLength={field === "name" ? 160 : field === "unit" ? 30 : 50} disabled={busy || (field === "unit" && !!editor.id)} value={editor.values[field]}
                  onChange={(event) => setEditor({ ...editor, values: { ...editor.values, [field]: event.target.value } })} />
              </label>)}
              <label className="cm-field">Category<select value={editor.values.category} disabled={busy} onChange={(event) =>
                setEditor({ ...editor, values: { ...editor.values, category: event.target.value as ItemInput["category"] } })}>
                <option>Material</option><option>Product</option>
              </select></label>
            </div>
            <div className="inventory-toolbar"><button className="cm-btn primary" disabled={busy}>Save item</button><button className="cm-btn ghost" type="button" disabled={busy} onClick={() => setEditor(undefined)}>Cancel</button></div>
          </form>}
          {movement && selectedItem && <form className="inventory-form" onSubmit={saveMovement}>
            <h3>{movement.type} · {selectedItem.name}</h3>
            <p>Available stock {quantity(selectedItem.stockMilli)} {selectedItem.unit}</p>
            <div className="cm-grid">
              {movement.type !== "Receipt" && <label className="cm-field">Employee<select required disabled={busy} value={movement.employeeId} onChange={(event) => updateMovement({ employeeId: event.target.value })}>
                <option value="">Select employee</option>{employees.filter((person) => movement.type === "Return" || person.employmentStatus === "Active").map((person) =>
                  <option key={person._id} value={person._id}>{person.employeeName} ({person.employeeCode})</option>)}
              </select></label>}
              <label className="cm-field">Quantity ({selectedItem.unit})<input required inputMode="decimal" value={movement.quantity} disabled={busy} onChange={(event) => updateMovement({ quantity: event.target.value })} /></label>
              <label className="cm-field cm-span-2">Purpose / Reference<textarea value={movement.note} maxLength={500} disabled={busy} onChange={(event) => updateMovement({ note: event.target.value })} /></label>
            </div>
            <div className="inventory-toolbar"><button className="cm-btn primary" disabled={busy}>Record {movement.type.toLowerCase()}</button><button className="cm-btn ghost" type="button" disabled={busy} onClick={() => setMovement(undefined)}>Cancel</button></div>
          </form>}
          <div className="inventory-table"><table className="cm-table">
            <thead><tr><th>Item / SKU</th><th>Category</th><th>Available</th><th>Actions</th></tr></thead>
            <tbody>{visible?.map((item) => <tr key={item._id}>
              <td><strong>{item.name}</strong><div className="cm-code">{item.sku}</div></td><td>{item.category}</td>
              <td>{quantity(item.stockMilli)} {item.unit}</td>
              <td><div className="inventory-toolbar">
                <button className="cm-icon-btn" aria-label={`Edit ${item.name}`} disabled={busy} onClick={() => openItem(item)}><Pencil size={16} /></button>
                <button className="cm-btn ghost" disabled={busy} onClick={() => openMovement(item, "Receipt")}>Add stock</button>
                <button className="cm-btn ghost" disabled={busy || item.stockMilli === 0} onClick={() => openMovement(item, "Issue")}>Issue</button>
                <button className="cm-btn ghost" disabled={busy} onClick={() => openMovement(item, "Return")}>Return</button>
              </div></td>
            </tr>)}</tbody>
          </table></div>
          {!visible?.length && <p className="cm-state">No matching inventory items.</p>}
        </>}
      </div>
      {items && <section className="cm-card inventory-card inventory-history">
        <h3>Items with employees</h3>
        {holdings.length ? <div className="inventory-table"><table className="cm-table">
          <thead><tr><th>Employee</th><th>Item / SKU</th><th>Quantity held</th></tr></thead>
          <tbody>{holdings.map((holding) => <tr key={`${holding._id.employee}-${holding._id.item}`}>
            <td>{holding.employee} {holding.employeeCode && `(${holding.employeeCode})`}</td>
            <td>{holding.item}<div className="cm-code">{holding.sku}</div></td>
            <td>{quantity(holding.quantityMilli)} {holding.unit}</td>
          </tr>)}</tbody>
        </table></div> : <p>No outstanding employee holdings.</p>}
      </section>}
      {history && <section className="cm-card inventory-card inventory-history">
        <h3>Stock transaction history</h3>
        <div className="inventory-table"><table className="cm-table">
          <thead><tr><th>Date (IST)</th><th>Item</th><th>Type</th><th>Employee</th><th>Quantity</th><th>Stock after</th><th>Recorded by / Purpose</th></tr></thead>
          <tbody>{history.data.map((entry) => <tr key={entry._id}>
            <td>{timestamp.format(new Date(entry.createdAt))}</td><td>{entry.item?.name ?? "Item unavailable"}</td><td>{entry.type}</td>
            <td>{entry.employee ? `${entry.employee.employeeName} (${entry.employee.employeeCode})` : "—"}</td>
            <td>{quantity(entry.quantityMilli)} {entry.item?.unit}</td><td>{quantity(entry.stockAfterMilli)}</td><td>{entry.source}<div>{entry.note}</div></td>
          </tr>)}</tbody>
        </table></div>
        {!history.data.length && <p>No stock transactions yet.</p>}
        <nav className="inventory-toolbar" aria-label="Transaction pages">
          <button className="cm-btn ghost" disabled={busy || page === 1} onClick={() => { setEditor(undefined); setMovement(undefined); refresh(page - 1); }}>Previous</button>
          <span>Page {page}</span>
          <button className="cm-btn ghost" disabled={busy || !history.hasMore} onClick={() => { setEditor(undefined); setMovement(undefined); refresh(page + 1); }}>Next</button>
        </nav>
      </section>}
    </section>
  );
}
