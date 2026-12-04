import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
// npm i html2pdf.js
// If TypeScript complains about types, add:  declare module "html2pdf.js";  in src/vite-env.d.ts
import html2pdf from "html2pdf.js";
import InvoiceSheet, { type InvoiceBill, type InvoiceCustomer } from "../components/InvoiceSheet";

import api from "../../../services/api";
import type { CompanyDetails } from "../../../utils/companyDetails";
import { companyDetailsApi } from "../../companyDetails/companyDetailsApi";

async function getJson<T>(path: string): Promise<T> {
  return (await api.get<{ data: T }>(path)).data.data;
}

export default function InvoiceDocument() {
  const { id } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const sheetRef = useRef<HTMLDivElement>(null);
  const autoDownloaded = useRef(false);

  const [bill, setBill] = useState<InvoiceBill | null>(null);
  const [customer, setCustomer] = useState<InvoiceCustomer | null>(null);
  const [company, setCompany] = useState<CompanyDetails | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const [b, profile] = await Promise.all([
          getJson<InvoiceBill & { documentType?: string }>(`/service-bills/${id}`),
          companyDetailsApi.forDocument(),
        ]);
        if (b.documentType === "Proforma") throw new Error("Create the invoice from the proforma before viewing its invoice PDF.");
        setCompany(profile);
        setBill(b);
        // the bill only carries customer code + name, so load the full customer for GSTIN/address
        const customerId = typeof b.customer === "object" ? b.customer._id : b.customer;
        try {
          setCustomer(await getJson<InvoiceCustomer>(`/customers/${customerId}`));
        } catch {
          setCustomer(null); // invoice still renders with the name from the bill
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load invoice");
      }
    })();
  }, [id]);

  const download = async () => {
    if (!sheetRef.current || !bill) return;
    setBusy(true);
    try {
      await html2pdf()
        .set({
          margin: 0,
          filename: `${bill.invoiceNumber}.pdf`,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        })
        .from(sheetRef.current)
        .save();
    } finally {
      setBusy(false);
    }
  };

  // ?download=1 -> start the PDF download automatically once the invoice has rendered
  useEffect(() => {
    if (bill && params.get("download") === "1" && !autoDownloaded.current) {
      autoDownloaded.current = true;
      const t = setTimeout(download, 400);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bill, customer]);

  if (error) return <div className="inv-state">{error}</div>;
  if (!bill || !company) return <div className="inv-state">Loading invoice...</div>;

  return (
    <div className="inv-page">
      <div className="inv-toolbar">
        <span>Invoice {bill.invoiceNumber}</span>
        <div className="inv-toolbar-actions">
          <button className="inv-btn secondary" onClick={() => window.print()}>
            Print
          </button>
          <button className="inv-btn" onClick={download} disabled={busy}>
            {busy ? "Preparing..." : "Download PDF"}
          </button>
        </div>
      </div>
      <div className="inv-scroll">
        <InvoiceSheet ref={sheetRef} bill={bill} customer={customer} company={company} />
      </div>
    </div>
  );
}
