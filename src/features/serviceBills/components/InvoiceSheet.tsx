import { forwardRef } from "react";
import { company } from "../../../utils/companyDetails";
import { amountInWords } from "../../../utils/amountInWords";
import "../ServiceBillInvoice.css";

export interface InvoiceItem {
  _id?: string;
  serviceDescription: string;
  sacCode: string;
  quantity: number;
  unit: string;
  rate: number;
  amount: number;
}

export interface InvoiceBill {
  invoiceNumber: string;
  invoiceDate: string;
  paymentDueDate: string;
  approvalStatus: string;
  servicePeriod?: { fromDate: string; toDate: string };
  customer: { _id: string; customerCode: string; customerLegalName: string } | string;
  project: { projectCode: string; projectName: string } | string | null;
  serviceReport?: { serviceReportNumber: string } | string | null;
  deliveryChallan?: { challanNumber: string } | string | null;
  items: InvoiceItem[];
  serviceDescriptionSummary?: string;
  termsAndConditions?: string;
  subtotal: number;
  discount: number;
  taxableValue: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  grandTotal: number;
}

export interface InvoiceCustomer {
  customerLegalName: string;
  gstin?: string;
  gstState?: string;
  stateCode?: string;
  billingAddress?: string;
  siteAddress?: string;
  contactPerson?: string;
  phoneNumber?: string;
  emailAddress?: string;
}

const date = (d?: string) => {
  if (!d) return "";
  const x = new Date(d);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(x.getDate())}-${p(x.getMonth() + 1)}-${x.getFullYear()}`;
};

const money = (n: number) =>
  Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface Props {
  bill: InvoiceBill;
  customer: InvoiceCustomer | null;
}

const InvoiceSheet = forwardRef<HTMLDivElement, Props>(({ bill, customer }, ref) => {
  const project = typeof bill.project === "object" && bill.project ? bill.project : null;
  const report = typeof bill.serviceReport === "object" && bill.serviceReport ? bill.serviceReport : null;
  const challan = typeof bill.deliveryChallan === "object" && bill.deliveryChallan ? bill.deliveryChallan : null;
  const customerName =
    customer?.customerLegalName ||
    (typeof bill.customer === "object" ? bill.customer.customerLegalName : "-");
  const half = bill.gstRate / 2;
  const totalTax = (bill.cgst || 0) + (bill.sgst || 0);
  const sacCodes = Array.from(new Set(bill.items.map((i) => i.sacCode).filter(Boolean))).join(", ");
  const placeOfSupply = customer?.gstState || "";

  const party = (address?: string) => (
    <>
      <strong className="n">{customerName}</strong>
      {address && <div>{address}</div>}
      <div className="gap" />
      {customer?.gstin && <div>GSTIN/UIN: <strong>{customer.gstin}</strong></div>}
      {placeOfSupply && (
        <div>
          {placeOfSupply}, Code: {customer?.stateCode}
        </div>
      )}
      <div>
        Contact: {customer?.contactPerson}
        {customer?.phoneNumber ? `, ${customer.phoneNumber}` : ""}
      </div>
    </>
  );

  return (
    <div className="inv-sheet" ref={ref}>
      <div className="inv-top">
        <span>TAX INVOICE</span>
        <span>(Original)</span>
      </div>

      <div className="inv-company">
        <h1>{company.name.toUpperCase()}</h1>
        <div>
          {company.address}
          {company.pincode ? ` - ${company.pincode}` : ""}
        </div>
        {company.gstin && <div><strong>GSTIN/UIN: {company.gstin}</strong></div>}
        <div>
          <strong>
            Contact: {company.phone}
            {company.email ? ` | ${company.email}` : ""}
          </strong>
        </div>
      </div>

      <div className="inv-two">
        <div>
          <span className="lbl">Buyer (Billed To)</span>
          {party(customer?.billingAddress)}
          {placeOfSupply && <div>Place of Supply: <strong>{placeOfSupply}</strong></div>}
        </div>
        <div>
          <span className="lbl">Consignee (Ship to)</span>
          {party(customer?.siteAddress || customer?.billingAddress)}
        </div>
      </div>

    <div className="inv-two meta-wrap">

    
      <div className="inv-meta">
        <div><span>Invoice No.</span><strong>{bill.invoiceNumber}</strong></div>
        <div><span>Dated</span><strong>{date(bill.invoiceDate)}</strong></div>
        <div><span>Delivery Note</span></div>
        <div>
          <span>Delivery Note Date</span>
        </div>
        <div><span>Buyer's Order No.</span></div>
        <div><span>Dated</span></div>
        
      </div>


       <div className="inv-meta">
        <div><span>Destination</span></div>
        <div><span>Transport</span></div>
        <div><span>Vehicle No.</span></div>
        <div>
          <span>LR-RR No./Date</span>
        </div>
        <div><span>E-Way Bill No.</span></div>
        <div><span>Payment Terms</span></div>
      </div>
    </div>



      <table className="inv-items">
        <thead>
          <tr>
            <th className="c">S. No</th>
            <th>Description of Service</th>
            <th className="c">HSN/SAC</th>
            <th className="c">GST Rate</th>
            <th className="r">Quantity</th>
            <th className="r">Rate</th>
            <th className="r">Amount</th>
          </tr>
        </thead>
        <tbody>
          {bill.items.map((it, i) => (
            <tr key={it._id ?? i}>
              <td className="c">{i + 1}</td>
              <td><strong>{it.serviceDescription}</strong></td>
              <td className="c">{it.sacCode}</td>
              <td className="c">{bill.gstRate} %</td>
              <td className="r">{it.quantity} {it.unit}</td>
              <td className="r">{money(it.rate)}</td>
              <td className="r">{money(it.amount)}</td>
            </tr>
          ))}
          {bill.discount > 0 && (
            <tr>
              <td />
              <td><strong>Discount</strong></td>
              <td colSpan={4} />
              <td className="r">- {money(bill.discount)}</td>
            </tr>
          )}
          <tr>
            <td />
            <td><strong>SGST @ {half}%</strong></td>
            <td colSpan={4} />
            <td className="r">{money(bill.sgst)}</td>
          </tr>
          <tr>
            <td />
            <td><strong>CGST @ {half}%</strong></td>
            <td colSpan={4} />
            <td className="r">{money(bill.cgst)}</td>
          </tr>
          <tr className="inv-fill"><td colSpan={7} /></tr>
        </tbody>
        <tfoot>
          <tr>
            <td />
            <td>Total</td>
            <td colSpan={4} />
            <td className="r">₹ {money(bill.grandTotal)}</td>
          </tr>
        </tfoot>
      </table>

      <div className="inv-words">
        <div>
          Amount Chargeable (in words)
          <br />
          <strong>{amountInWords(bill.grandTotal)}</strong>
        </div>
        <em>E &amp; O.E</em>
      </div>

      <table className="inv-tax">
        <thead>
          <tr>
            <th rowSpan={2}>HSN/SAC</th>
            <th rowSpan={2} className="r">Taxable Value</th>
            <th colSpan={2} className="c">CGST</th>
            <th colSpan={2} className="c">SGST/UTGST</th>
            <th rowSpan={2} className="r">Total Tax Amount</th>
          </tr>
          <tr>
            <th className="r">Rate</th>
            <th className="r">Amount</th>
            <th className="r">Rate</th>
            <th className="r">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>{sacCodes}</td>
            <td className="r">{money(bill.taxableValue)}</td>
            <td className="r">{half}%</td>
            <td className="r">{money(bill.cgst)}</td>
            <td className="r">{half}%</td>
            <td className="r">{money(bill.sgst)}</td>
            <td className="r">{money(totalTax)}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td className="r">Total</td>
            <td className="r">{money(bill.taxableValue)}</td>
            <td />
            <td className="r">{money(bill.cgst)}</td>
            <td />
            <td className="r">{money(bill.sgst)}</td>
            <td className="r">{money(totalTax)}</td>
          </tr>
        </tfoot>
      </table>

      <div className="inv-words col">
  <div>
    Tax Amount (in words): <strong>{amountInWords(totalTax)}</strong>
  </div>
  <div>Remarks : {bill.serviceDescriptionSummary}</div>
  <div>
    <u>Declaration</u>
    <div>
      We declare that this invoice shows the actual price of the services described and that all particulars
      are true and correct.
    </div>
  </div>
</div>

      <div className="inv-two foot">
        <div>
          {company.pan && <div>Company's PAN : <strong>{company.pan}</strong></div>}
          {company.cin && <div>Company's CIN : <strong>{company.cin}</strong></div>}
          <div className="gap" />
         
          <div className="gap" />
          <div>Customer's Seal and Signature</div>
        </div>
        <div className="inv-sign">
          <div>
            {company.bank.accountNo && (
              <>
                <strong>Company's Bank Details</strong>
                <div>Bank Name : <strong>{company.bank.name}</strong></div>
                <div>A/c No. : <strong>{company.bank.accountNo}</strong></div>
                <div>Branch &amp; IFS Code : {company.bank.branch} &amp; {company.bank.ifsc}</div>
              </>
            )}
          </div>
          <div className="right">
            <strong>For {company.name.toUpperCase()}</strong>
            <br />
            <br />
            <br />
            Authorised Signatory
          </div>
        </div>
      </div>

      <div className="inv-note">
        SUBJECT TO {company.jurisdiction} JURISDICTION &nbsp;·&nbsp; This is a Computer Generated Invoice
      </div>
    </div>
  );
});

InvoiceSheet.displayName = "InvoiceSheet";
export default InvoiceSheet;