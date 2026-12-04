import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import html2pdf from "html2pdf.js";
import { getErrorMessage } from "../../utils/helpers";
import { serviceBillDocumentApi, type SavedBill } from "./serviceBillDocumentApi";
import ServiceBillSheet from "./ServiceBillSheet";
import type { CompanyDetails } from "../../utils/companyDetails";
import { companyDetailsApi } from "../companyDetails/companyDetailsApi";
import "./ServiceBillDraft.css";

export default function ServiceBillPdf() {
  const { id } = useParams();
  const [result, setResult] = useState<{ id: string; bill: SavedBill; company: CompanyDetails } | { id: string; error: string }>();
  const [pdfError, setPdfError] = useState("");
  const [busy, setBusy] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const saving = useRef(false);
  const current = result?.id === id ? result : undefined;
  const document = current && "bill" in current ? current : undefined;
  const bill = document?.bill;

  useEffect(() => {
    if (!id) return;
    let active = true;
    Promise.all([serviceBillDocumentApi.get(id), companyDetailsApi.forDocument()]).then(([bill, company]) => {
      if (active) setResult({ id, bill, company });
    }).catch((error: unknown) => {
      if (active) setResult({ id, error: getErrorMessage(error) });
    });
    return () => { active = false; };
  }, [id]);

  async function download() {
    if (saving.current || !sheet.current || !bill) return;
    saving.current = true;
    setBusy(true);
    setPdfError("");
    try {
      const pagination = { pagebreak: { mode: ["css"], avoid: [".sb-doc-header", ".sb-parties", ".sb-bill-meta", "tr", ".sb-document-footer", ".sb-summary"] } };
      await html2pdf().set({
        margin: 8,
        filename: `ServiceBill-${bill.number.replace(/[^a-z0-9_-]/gi, "-")}.pdf`,
        html2canvas: { scale: 2, windowWidth: 1024 },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        ...pagination,
      }).from(sheet.current).save();
    } catch {
      setPdfError("Could not download the service bill draft.");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <main className="inv-page sb-document-page">
      <div className="inv-toolbar sb-document-toolbar">
        <span>Service bill {bill?.number}</span>
        <div className="inv-toolbar-actions">
          <Link className="inv-btn secondary" to="/service-bill">Back to bills</Link>
          <button className="inv-btn secondary" disabled={!bill || busy} onClick={() => window.print()}>Print</button>
          <button className="inv-btn" disabled={!bill || busy} onClick={() => void download()}>
            {busy ? "Preparing…" : "Download PDF"}
          </button>
        </div>
      </div>
      {pdfError && <p className="sb-document-error" role="alert">{pdfError}</p>}
      {bill && !bill.charges && (
        <p className="sb-document-error" role="status">
          This draft has no saved GST totals. Return to Service Bills, edit the draft, and save the Discount and GST fields.
        </p>
      )}
      {current && "error" in current ? <p className="inv-state" role="alert">{current.error}</p>
        : !bill ? <p className="inv-state" role="status">Loading service bill…</p>
        : <div className="sb-preview"><div className="sb-paper"><ServiceBillSheet bill={document.bill} sheetRef={sheet} company={document.company} /></div></div>}
    </main>
  );
}
