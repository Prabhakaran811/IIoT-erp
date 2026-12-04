import type { Ref } from "react";
import { amountInWords } from "../../utils/amountInWords";
import type { CompanyDetails } from "../../utils/companyDetails";
import { formatDate, formatMoney } from "../../utils/helpers";
import type { SavedBill } from "./serviceBillDocumentApi";
import logo from "./veyon-logo.png";
import "../invoices/InvoiceDocument.css";

export default function ServiceBillSheet({ bill, sheetRef, company }: {
  bill: SavedBill;
  company: CompanyDetails;
  sheetRef: Ref<HTMLDivElement>;
}) {
  const customer = bill.customerSnapshot;
  const references = Object.entries(bill.references ?? {}).filter(([, value]) => value?.trim());
  const subtotal = bill.subtotalPaise / 100;
  const charges = bill.charges;
  const showPaise = (paise?: number) => paise === undefined ? "Pending" : formatMoney(paise / 100);
  const rateLabel = charges ? ` (${charges.gstRate / 2}%)` : "";
  const totals = [
    ["Subtotal", formatMoney(subtotal)],
    ["Discount", showPaise(charges?.discountPaise)],
    ["Taxable amount", showPaise(charges?.taxablePaise)],
    [`CGST${rateLabel}`, showPaise(charges?.cgstPaise)],
    [`SGST${rateLabel}`, showPaise(charges?.sgstPaise)],
    ["Round off", showPaise(charges?.roundOffPaise)],
  ];

  return (
    <div className="inv-sheet sb-sheet" ref={sheetRef}>
      <header className="sb-doc-header">
        <div>
          <img src={logo} alt="Veyon Automation" />
          <div>{company.address}{company.pincode && ` - ${company.pincode}`}</div>
          <div>{[company.phone.trim(), company.email].filter(Boolean).join(" | ")}</div>
          {company.gstin && <div>GSTIN/UIN: <strong>{company.gstin}</strong></div>}
        </div>
        <div className="sb-doc-title">
          <h1>SERVICE BILL</h1>
          <div>Draft</div>
          <div>Bill No. <strong>{bill.number}</strong></div>
          <div>Bill date <strong>{formatDate(bill.billDate)}</strong></div>
        </div>
      </header>
      <div className="inv-two sb-parties">
        <div>
          <span className="lbl">Bill to</span>
          <strong className="n">{customer.customerLegalName}</strong>
          {customer.billingAddress && <div className="sb-lines">{customer.billingAddress}</div>}
          {customer.gstin && <div>GSTIN/UIN: <strong>{customer.gstin}</strong></div>}
          {customer.gstState && <div>{customer.gstState}{customer.stateCode && `, Code: ${customer.stateCode}`}</div>}
        </div>
        <div>
          <span className="lbl">Reference details</span>
          {references.map(([label, value]) => <div key={label}>{label}: <strong>{value}</strong></div>)}
          {!references.length && <span>-</span>}
        </div>
      </div>
      <div className="inv-meta sb-bill-meta">
        <div><span>Financial year</span><strong>{bill.financialYear}</strong></div>
        <div><span>Due date</span><strong>{bill.dueDate ? formatDate(bill.dueDate) : "-"}</strong></div>
      </div>
      <table className="inv-items sb-item-table">
        <colgroup><col className="sb-col-number" /><col className="sb-col-description" /><col /><col />
          <col className="sb-col-money" /><col className="sb-col-money" /></colgroup>
        <thead><tr>
          <th scope="col" className="c">No.</th><th scope="col">Description of Service</th>
          <th scope="col" className="c">SAC</th><th scope="col" className="r">Quantity</th>
          <th scope="col" className="r">Rate (INR)</th><th scope="col" className="r">Amount (INR)</th>
        </tr></thead>
        <tbody>{bill.items.map((item, index) => <tr key={index}>
          <td className="c">{index + 1}</td><td><strong>{item.description}</strong></td><td className="c">{item.sac || "-"}</td>
          <td className="r">{item.quantity} {item.unit}</td>
          <td className="r">{formatMoney(Number(item.rate))}</td><td className="r">{formatMoney(item.amountPaise / 100)}</td>
        </tr>)}</tbody>
      </table>
      <div className="sb-sheet-fill" aria-hidden="true" />
      <div className="sb-summary">
        <dl>
          {totals.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          <div className="sb-grand-total"><dt>Grand total (INR)</dt><dd>{showPaise(charges?.grandTotalPaise)}</dd></div>
        </dl>
      </div>
      <div className="inv-words col"><div>{charges ? "Amount in words" : "Subtotal in words"}<br />
        <strong>{amountInWords(charges ? charges.grandTotalPaise / 100 : subtotal)}</strong></div></div>
      <div className="inv-two sb-payment">
        <div>
          <strong>Bank details</strong>
          <div>{company.bank.accountName}</div>
          {company.bank.name && <div>Bank: {company.bank.name}</div>}
          {company.bank.accountNo && <div>Account No.: {company.bank.accountNo}</div>}
          {company.bank.ifsc && <div>IFSC: {company.bank.ifsc}</div>}
        </div>
        <div>
          <strong>Payment details</strong>
          <div>Payment terms: {bill.terms || "-"}</div>
          <div>Due date: {bill.dueDate ? formatDate(bill.dueDate) : "-"}</div>
        </div>
      </div>
      {bill.notes && <div className="inv-words col sb-lines"><div><strong>Terms and conditions</strong><div>{bill.notes}</div></div></div>}
      <div className="sb-document-footer">
        <div className="inv-two">
          <div className="inv-sign"><span>Customer's Seal and Signature</span></div>
          <div className="inv-sign right"><strong>For {company.name.toUpperCase()}</strong><span>Authorised Signatory</span></div>
        </div>
        <div className="inv-note">This is a Computer Generated Service Bill Draft</div>
      </div>
    </div>
  );
}
