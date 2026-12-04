import type { Ref } from "react";
import type { CompanyDetails } from "../../../utils/companyDetails";
import { formatDate } from "../../../utils/helpers";
import { totalQty, type DeliveryChallan } from "../deliveryChallanTypes";

const Cell = ({ label, value }: { label: string; value?: string }) => (
  <div><span>{label}</span><strong>{value || "-"}</strong></div>
);

export default function DeliveryChallanSheet({ challan: c, sheetRef, company }: {
  challan: DeliveryChallan;
  company: CompanyDetails;
  sheetRef: Ref<HTMLDivElement>;
}) {
  const customer = typeof c.customer === "object" ? c.customer : null;
  const project = typeof c.project === "object" ? c.project : null;
  const projectLabel = [project?.projectName, project?.projectCode && `(${project.projectCode})`].filter(Boolean).join(" ");
  const state = [c.state, c.stateCode && `Code ${c.stateCode}`].filter(Boolean).join(", ");
  const contact = [c.contactPerson, c.contactNumber].filter(Boolean).join(", ");
  const items = c.items ?? [];

  return (
    <div className="inv-sheet dc-challan-sheet" ref={sheetRef}>
      <div className="inv-top"><span>DELIVERY CHALLAN</span><span>(Original)</span></div>
      <header className="inv-company">
        <h1>{company.name.toUpperCase()}</h1>
        <div>{company.address}{company.pincode && ` - ${company.pincode}`}</div>
        {company.gstin && <div>GSTIN/UIN: <strong>{company.gstin}</strong></div>}
        <div><strong>Contact: {company.phone}{company.email && ` | ${company.email}`}</strong></div>
      </header>

      <div className="inv-two dc-party">
        <div>
          <span className="lbl">Customer</span>
          <strong className="n">{customer?.customerLegalName || "-"}</strong>
          {c.customerAddress && <div className="dc-preserve-lines">{c.customerAddress}</div>}
          {c.customerGSTIN && <div>GSTIN/UIN: <strong>{c.customerGSTIN}</strong></div>}
          {state && <div>{state}</div>}
          {contact && <div>Contact: {contact}</div>}
        </div>
        <div>
          <span className="lbl">Delivery site</span>
          <strong className="n">{c.deliverySiteLocation || "-"}</strong>
          {c.purposeOfDelivery && <div>Purpose: {c.purposeOfDelivery}</div>}
        </div>
      </div>

      <div className="inv-two dc-meta">
        <div className="inv-meta">
          <Cell label="Challan No." value={c.challanNumber} />
          <Cell label="Dated" value={formatDate(c.challanDate)} />
          <Cell label="Challan type" value={c.challanType} />
          <Cell label="Status" value={c.status} />
          <Cell label="PO / Work order No." value={c.poWorkOrderReference} />
          <Cell label="PO date" value={c.poDate ? formatDate(c.poDate) : undefined} />
        </div>
        <div className="inv-meta">
          <Cell label="Project" value={projectLabel} />
          <Cell label="Transporter" value={c.transporterName} />
          <Cell label="Vehicle No." value={c.vehicleNumber} />
          <Cell label="E-Way Bill No." value={c.ewayBillNumber} />
          <div className="dc-meta-wide"><span>Responsible person</span><strong>{c.responsiblePerson || "-"}</strong></div>
        </div>
      </div>

      <table className="inv-items dc-sheet-items">
        <colgroup>
          <col className="dc-col-number" /><col className="dc-col-description" /><col />
          <col className="dc-col-tax" /><col className="dc-col-quantity" /><col /><col />
        </colgroup>
        <thead>
          <tr>
            <th scope="col" className="c">S. No.</th>
            <th scope="col">Description of Goods</th>
            <th scope="col">Part No.</th>
            <th scope="col" className="c">HSN/SAC</th>
            <th scope="col" className="r">Quantity</th>
            <th scope="col">Serial / Tag</th>
            <th scope="col">Remarks</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={item._id ?? index}>
              <td className="c">{index + 1}</td>
              <td><strong>{item.itemDescription}</strong></td>
              <td>{item.partNumber || "-"}</td>
              <td className="c">{item.hsnSac || "-"}</td>
              <td className="r">{item.quantity} {item.unit}</td>
              <td>{item.serialNumberOrTag || "-"}</td>
              <td>{item.remarks || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="dc-sheet-fill" aria-hidden="true" />
      <div className="dc-sheet-total"><strong>Total quantity</strong><strong>{totalQty(items)}</strong></div>

      {(c.specialInstructions || c.termsAndConditions) && (
        <div className="inv-words col dc-preserve-lines">
          {c.specialInstructions && <div><strong>Special instructions</strong><div>{c.specialInstructions}</div></div>}
          {c.termsAndConditions && <div><strong>Terms and conditions</strong><div>{c.termsAndConditions}</div></div>}
        </div>
      )}

      <div className="dc-sheet-footer">
        <div className="inv-two">
          <div>Receiver's Seal and Signature</div>
          <div className="inv-sign right">
            <strong>For {company.name.toUpperCase()}</strong>
            <span>Authorised Signatory</span>
          </div>
        </div>
        <div className="inv-note">This is a Computer Generated Delivery Challan</div>
      </div>
    </div>
  );
}
