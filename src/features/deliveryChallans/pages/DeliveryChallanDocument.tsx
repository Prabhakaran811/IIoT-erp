import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import DeliveryChallanSheet from "../components/DeliveryChallanSheet";
import { getErrorMessage } from "../../../utils/helpers";
import { deliveryChallanApi } from "../deliveryChallanApi";
import { downloadDeliveryChallan } from "../downloadDeliveryChallan";
import type { DeliveryChallan } from "../deliveryChallanTypes";
import type { CompanyDetails } from "../../../utils/companyDetails";
import { companyDetailsApi } from "../../companyDetails/companyDetailsApi";
import "../../invoices/InvoiceDocument.css";
import "../DeliveryChallanManagement.css";

export default function DeliveryChallanDocument() {
  const { id } = useParams();
  const [result, setResult] = useState<{ id: string; challan: DeliveryChallan; company: CompanyDetails } | { id: string; error: string }>();
  const [pdfError, setPdfError] = useState("");
  const [busy, setBusy] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const saving = useRef(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    Promise.all([deliveryChallanApi.getById(id), companyDetailsApi.forDocument()]).then(([challan, company]) => {
      if (active) setResult({ id, challan, company });
    }).catch((error: unknown) => {
      if (active) setResult({ id, error: getErrorMessage(error) });
    });
    return () => { active = false; };
  }, [id]);

  const current = result?.id === id ? result : undefined;
  const document = current && "challan" in current ? current : undefined;
  const c = document?.challan;

  async function download() {
    if (!sheet.current || !c || saving.current) return;
    saving.current = true;
    setBusy(true);
    setPdfError("");
    try {
      await downloadDeliveryChallan(sheet.current, c.challanNumber);
    } catch {
      setPdfError("Could not download the delivery challan. Try again.");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <main className="inv-page dc-document-page">
      <div className="inv-toolbar dc-document-toolbar">
        <span>Delivery challan {c?.challanNumber}</span>
        <div className="inv-toolbar-actions">
          <Link className="inv-btn secondary" to="/delivery-challans">Back to challans</Link>
          <button className="inv-btn secondary" disabled={!c || busy} onClick={() => window.print()}>Print</button>
          <button className="inv-btn" disabled={!c || busy} onClick={() => void download()}>
            {busy ? "Preparing…" : "Download PDF"}
          </button>
        </div>
      </div>
      {pdfError && <p className="dc-document-error" role="alert">{pdfError}</p>}
      {current && "error" in current ? (
        <p className="inv-state" role="alert">{current.error}</p>
      ) : !document ? (
        <p className="inv-state" role="status">Loading delivery challan…</p>
      ) : (
        <div className="inv-scroll dc-document-scroll">
          <div className="dc-paper">
            <DeliveryChallanSheet challan={document.challan} sheetRef={sheet} company={document.company} />
          </div>
        </div>
      )}
    </main>
  );
}
