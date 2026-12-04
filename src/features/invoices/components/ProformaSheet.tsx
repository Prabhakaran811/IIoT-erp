import { forwardRef } from "react";
import type { CompanyDetails } from "../../../utils/companyDetails";
import { amountInWords } from "../../../utils/amountInWords";
import type { InvoiceBill, InvoiceCustomer } from "./InvoiceSheet";
import "../ProformaInvoice.css";

const p2 = (n: number) => String(n).padStart(2, "0");
const date = (d?: string | Date) => {
  if (!d) return "";
  const x = new Date(d);
  return `${p2(x.getDate())}-${p2(x.getMonth() + 1)}-${x.getFullYear()}`;
};
const money = (n: number) =>
  Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const VALID_DAYS = 15;
const termsFor = (companyName: string) => [
  "This is a Proforma Invoice and not a tax invoice. A Tax Invoice will be issued on supply / completion of services.",
  "Work will commence only after receipt of the advance payment.",
  "Prices are valid until the 'Valid Until' date mentioned above.",
  `Payment by cheque / NEFT / RTGS / UPI in favour of ${companyName.toUpperCase()}.`,
  "Any change in scope of work may revise the quoted amount.",
];

interface Props {
  bill: InvoiceBill;
  customer: InvoiceCustomer | null;
  company: CompanyDetails;
}

const ProformaSheet = forwardRef<HTMLDivElement, Props>(({ bill, customer, company }, ref) => {
  const TERMS = termsFor(company.name);
  const customerName =
    customer?.customerLegalName ||
    (typeof bill.customer === "object" ? bill.customer.customerLegalName : "-");
  const half = bill.gstRate / 2;
  const today = new Date();
  const validUntil = new Date(today.getTime() + VALID_DAYS * 24 * 60 * 60 * 1000);
  // INV-2026-001 -> PI-2026-001 (change if you store a separate proforma number)
  const proformaNo = bill.invoiceNumber.replace(/^INV/i, "PI");

  const party = (address?: string) => (
    <>
      <strong className="n">{customerName}</strong>
      {address && <div>{address}</div>}
      {customer?.gstin && <div>GSTIN/UIN: {customer.gstin}</div>}
      {customer?.gstState && (
        <div>
          State: {customer.gstState}, Code: {customer.stateCode}
        </div>
      )}
      <div>
        Contact: {customer?.contactPerson}
        {customer?.phoneNumber ? `, ${customer.phoneNumber}` : ""}
      </div>
    </>
  );

  return (
    <div className="pf-sheet" ref={ref}>
      <div className="pf-head">
        <h1>{company.name.toUpperCase()}</h1>
        <div>
          {company.address}
          {company.pincode ? ` - ${company.pincode}` : ""}
        </div>
        <div>
          Contact: {company.phone}
          {company.email ? ` | Email: ${company.email}` : ""}
        </div>
        {company.gstin && <div>GSTIN: {company.gstin}</div>}
        <h2>PROFORMA INVOICE</h2>
      </div>

      <div className="pf-notice">This is not a tax invoice. Issued for advance payment / order confirmation only.</div>

      <div className="pf-two pf-meta-wrap">
        <div className="pf-meta">
          <div><span>Proforma Invoice #</span><strong>{proformaNo}</strong></div>
          <div><span>Buyer's Order No.</span></div>
          <div><span>Proforma Date</span><strong>{date(today)}</strong></div>
          <div><span>Order Date</span></div>
          <div><span>Valid Until</span><strong>{date(validUntil)}</strong></div>
          <div><span>Place of Supply</span>{customer?.gstState}</div>
        </div>
        <div className="pf-meta">
          <div><span>Payment Terms</span><strong>100% advance</strong></div>
          <div><span>Delivery Terms</span></div>
          <div><span>Project</span>{typeof bill.project === "object" && bill.project ? bill.project.projectName : ""}</div>
          <div><span>Service Period</span>{bill.servicePeriod ? `${date(bill.servicePeriod.fromDate)} to ${date(bill.servicePeriod.toDate)}` : ""}</div>
          <div />
          <div />
        </div>
      </div>

      <div className="pf-two">
        <div>
          <span className="lbl">Bill To</span>
          {party(customer?.billingAddress)}
        </div>
        <div>
          <span className="lbl">Ship To</span>
          {party(customer?.siteAddress || customer?.billingAddress)}
        </div>
      </div>

      <table className="pf-items">
        <thead>
          <tr>
            <th className="c">#</th>
            <th>Item &amp; Description</th>
            <th className="c">HSN/SAC</th>
            <th className="c">GST %</th>
            <th className="r">Qty</th>
            <th className="r">Rate (₹)</th>
            <th className="r">Amount (₹)</th>
          </tr>
        </thead>
        <tbody>
          {bill.items.map((it, i) => (
            <tr key={it._id ?? i}>
              <td className="c">{i + 1}</td>
              <td><strong>{it.serviceDescription}</strong></td>
              <td className="c">{it.sacCode}</td>
              <td className="c">{bill.gstRate}%</td>
              <td className="r">{it.quantity} {it.unit}</td>
              <td className="r">{money(it.rate)}</td>
              <td className="r">{money(it.amount)}</td>
            </tr>
          ))}
          <tr className="pf-fill"><td colSpan={7} /></tr>
        </tbody>
      </table>

      <div className="pf-sum">
        <div className="pf-sum-left">
          <div>
            Amount Chargeable (in words)
            <br />
            <strong>{amountInWords(bill.grandTotal)}</strong>
          </div>
          <div className="gap" />
          <strong>Bank Details</strong>
          <div>
            A/c Name: {company.bank.accountName}
            {company.bank.name ? ` | Bank: ${company.bank.name}${company.bank.branch ? ", " + company.bank.branch : ""}` : ""}
          </div>
          <div>
            {company.bank.accountNo ? `A/c No: ${company.bank.accountNo}` : ""}
            {company.bank.ifsc ? ` | IFSC: ${company.bank.ifsc}` : ""}
            {company.bank.upi ? ` | UPI: ${company.bank.upi}` : ""}
          </div>
        </div>
        <table className="pf-totals">
          <tbody>
            <tr><td>Sub Total</td><td className="r">{money(bill.subtotal)}</td></tr>
            <tr><td>GST Rate</td><td className="r">{bill.gstRate}%</td></tr>
            {bill.discount > 0 && <tr><td>Discount</td><td className="r">-{money(bill.discount)}</td></tr>}
            <tr><td>Taxable Value</td><td className="r">{money(bill.taxableValue)}</td></tr>
            <tr><td>CGST @ {half}%</td><td className="r">{money(bill.cgst)}</td></tr>
            <tr><td>SGST @ {half}%</td><td className="r">{money(bill.sgst)}</td></tr>
            <tr className="pf-grand"><td>Total Amount Payable</td><td className="r">₹ {money(bill.grandTotal)}</td></tr>
          </tbody>
        </table>
      </div>

      <div className="pf-block">
        <strong>Terms &amp; Conditions</strong>
        <ol>
          {TERMS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
        {bill.serviceDescriptionSummary && <div>Remarks: {bill.serviceDescriptionSummary}</div>}
        <div className="pf-decl">
          Declaration: We declare that this proforma invoice shows the actual price of the goods / services described
          and that all particulars are true and correct.
        </div>
      </div>

      <div className="pf-two pf-foot">
        <div>Customer's Acceptance (Seal &amp; Signature)</div>
        <div className="pf-sign">
          <div className="right"><strong>For {company.name.toUpperCase()}</strong></div>
          <div className="right">Authorised Signatory</div>
        </div>
      </div>

      <div className="pf-note">
        SUBJECT TO {company.jurisdiction} JURISDICTION &nbsp;·&nbsp; This is a Computer Generated Proforma Invoice &nbsp;·&nbsp; E. &amp; O.E.
      </div>
    </div>
  );
});

ProformaSheet.displayName = "ProformaSheet";
export default ProformaSheet;
