import { Eye, Pencil, Trash2, Lock, CalendarDays, Wrench, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import type { Customer } from "../../customers/customerTypes";
import type { Project } from "../../projects/projectTypes";
import { refId, type DeliveryChallan } from "../../deliveryChallans/deliveryChallanTypes";
import type { ServiceReport } from "../../serviceReports/serviceReportTypes";
import { BILL_STATUSES, billTotals, isEditable, type Invoice } from "../invoiceTypes";
import DocumentStatus from "../../../components/common/DocumentStatus";
import { formatDate, formatMoney } from "../../../utils/helpers";

interface Props {
  bills: Invoice[];
  customers: Customer[];
  projects: Project[];
  challans: DeliveryChallan[];
  reports: ServiceReport[];
  proformas?: boolean;
  converting?: boolean;
  onConvert: (b: Invoice) => void;
  onStatusChange: (b: Invoice, status: string) => void;
  onEdit: (b: Invoice) => void;
  onDelete: (b: Invoice) => void;
}

const statusClass = (s: string) => s.toLowerCase().replace(/\s+/g, "-");

const handleView = (b: Invoice) =>
  window.open(`/invoices/${b._id}/invoice?download=1`, "_blank", "noopener");

export const customerOf = (b: Invoice, customers: Customer[]) =>
  customers.find((x) => x._id === refId(b.customer));

export const customerNameOf = (b: Invoice, customers: Customer[]) =>
  (typeof b.customer === "object" && b.customer?.customerLegalName) ||
  customerOf(b, customers)?.customerLegalName ||
  "-";

export const projectNameOf = (b: Invoice, projects: Project[]) =>
  (typeof b.project === "object" && b.project?.projectName) ||
  projects.find((x) => x._id === refId(b.project))?.projectName ||
  "-";

export const reportNumberOf = (b: Invoice, reports: ServiceReport[]) => {
  if (!b.serviceReport) return "";
  return (
    (typeof b.serviceReport === "object" && b.serviceReport.serviceReportNumber) ||
    reports.find((x) => x._id === refId(b.serviceReport))?.serviceReportNumber ||
    ""
  );
};

export const challanNumberOf = (b: Invoice, challans: DeliveryChallan[]) => {
  if (!b.deliveryChallan) return "";
  return (
    (typeof b.deliveryChallan === "object" && b.deliveryChallan.challanNumber) ||
    challans.find((x) => x._id === refId(b.deliveryChallan))?.challanNumber ||
    ""
  );
};

export default function InvoiceTable({
  bills,
  customers,
  proformas,
  converting,
  onConvert,
  onStatusChange,
  projects,
  challans,
  reports,
  onEdit,
  onDelete,
}: Props) {
  return (
    <div className="cm-table-wrap">
      <table className="cm-table">
        <thead>
          <tr>
            <th>Invoice</th>
            <th>Customer and project</th>
            <th>Linked documents</th>
            <th>Amount</th>
            <th>Status</th>
            <th className="cm-th-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {bills.map((b) => {
            const totals = billTotals(b);
            const reportNo = reportNumberOf(b, reports);
            const challanNo = challanNumberOf(b, challans);
            const editable = isEditable(b.approvalStatus);

            return (
              <tr key={b._id}>
                <td>
                  <div className="cm-name">{b.invoiceNumber}</div>
                  <div className="cm-sub">
                    <CalendarDays size={13} /> {formatDate(b.invoiceDate)}
                  </div>
                  <div className="cm-sub">Due {formatDate(b.paymentDueDate)}</div>
                  {proformas && (
                    <div className="invoice-conversion-action">
                      {b.convertedInvoiceId
                        ? <Link className="cm-btn ghost" to={`/invoices/${b.convertedInvoiceId}/invoice`} target="_blank" rel="noopener">View linked invoice</Link>
                        : <button className="cm-btn ghost" disabled={converting || ["Cancelled", "Rejected"].includes(b.approvalStatus)}
                          onClick={() => onConvert(b)}>Create invoice</button>}
                    </div>
                  )}
                </td>

                <td>
                  <div className="cm-name-sm">{customerNameOf(b, customers)}</div>
                  <div className="cm-code">{projectNameOf(b, projects)}</div>
                </td>

                <td>
                  {reportNo || challanNo ? (
                    <div className="sb-chips">
                      {reportNo && (
                        <span className="sb-chip">
                          <Wrench size={12} /> {reportNo}
                        </span>
                      )}
                      {challanNo && (
                        <span className="sb-chip">
                          <Truck size={12} /> {challanNo}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="cm-sub">-</span>
                  )}
                </td>

                <td>
                  <div className="sb-amount">{formatMoney(totals.grandTotal)}</div>
                  <div className="cm-sub">Subtotal {formatMoney(totals.subtotal)}</div>
                  <div className="cm-sub">GST {b.gstRate}%</div>
                </td>

                <td>
                  <DocumentStatus value={b.approvalStatus} options={BILL_STATUSES}
                    className={`cm-badge sb-status ${statusClass(b.approvalStatus)}`}
                    label={`Change status for ${b.invoiceNumber}`} busy={converting}
                    onChange={editable && !b.convertedInvoiceId ? (status) => onStatusChange(b, status) : undefined} />
                </td>

                <td>
                  <div className="cm-actions">
                    <button className="cm-icon-btn" title="View / Print" aria-label="View PDF"
                      onClick={() => proformas ? window.open(`/invoices/${b._id}/proforma`, "_blank", "noopener") : handleView(b)}>
                      <Eye size={16} />
                    </button>
                    <button
                      className="cm-icon-btn"
                      disabled={!editable || Boolean(b.convertedInvoiceId)}
                      title={editable ? "Edit" : "Only Draft invoices can be edited"}
                      onClick={() => onEdit(b)}
                    >
                      {editable ? <Pencil size={16} /> : <Lock size={16} />}
                    </button>
                    {!proformas && !b.proformaId && <button
                      className="cm-icon-btn danger"
                      disabled={!editable}
                      title={editable ? "Delete" : "Only Draft invoices can be deleted"}
                      onClick={() => onDelete(b)}
                    >
                      <Trash2 size={16} />
                    </button>}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
