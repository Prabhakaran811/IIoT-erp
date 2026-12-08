import { Eye, Pencil, Trash2, Truck, MapPin, CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";
import type { Customer } from "../../customers/customerTypes";
import type { Project } from "../../projects/projectTypes";
import { CHALLAN_STATUSES, refId, totalQty, type DeliveryChallan } from "../deliveryChallanTypes";
import DocumentStatus from "../../../components/common/DocumentStatus";
import { formatDate } from "../../../utils/helpers";

interface Props {
  challans: DeliveryChallan[];
  customers: Customer[];
  projects: Project[];
  onEdit: (c: DeliveryChallan) => void;
  onStatusChange: (c: DeliveryChallan, status: string) => void;
  saving: boolean;
  onDelete: (c: DeliveryChallan) => void;
}

const statusClass = (s: string) => s.toLowerCase().replace(/\s+/g, "-");

export const customerNameOf = (c: DeliveryChallan, customers: Customer[]) =>
  (typeof c.customer === "object" && c.customer?.customerLegalName) ||
  customers.find((x) => x._id === refId(c.customer))?.customerLegalName ||
  "-";

export const projectOf = (c: DeliveryChallan, projects: Project[]) => {
  const p =
    typeof c.project === "object" && c.project?.projectName
      ? c.project
      : projects.find((x) => x._id === refId(c.project));
  return { name: p?.projectName ?? "-", code: p?.projectCode ?? "" };
};

export default function DeliveryChallanTable({
  challans,
  customers,
  projects,
  onEdit,
  onStatusChange,
  saving,
  onDelete,
}: Props) {
  return (
    <div className="cm-table-wrap">
      <table className="cm-table">
        <thead>
          <tr>
            <th>Challan</th>
            <th>Customer</th>
            <th>Project</th>
            <th>Transport</th>
            <th>Items</th>
            <th>Status</th>
            <th className="cm-th-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {challans.map((c) => {
            const project = projectOf(c, projects);
            return (
              <tr key={c._id}>
                <td>
                  <div className="cm-name">{c.challanNumber}</div>
                  <div className="cm-sub">
                    <CalendarDays size={13} /> {formatDate(c.challanDate)}
                  </div>
                  <span className="dc-type">{c.challanType}</span>
                </td>

                <td>
                  <div className="cm-name-sm">{customerNameOf(c, customers)}</div>
                  <div className="cm-sub">
                    <MapPin size={13} /> {c.deliverySiteLocation || c.state || "-"}
                  </div>
                </td>

                <td>
                  <div className="cm-name-sm">{project.name}</div>
                  <div className="cm-code">{project.code}</div>
                  {c.poWorkOrderReference && (
                    <div className="cm-sub">PO: {c.poWorkOrderReference}</div>
                  )}
                </td>

                <td>
                  <div className="cm-gstin">{c.vehicleNumber || "-"}</div>
                  <div className="cm-sub">
                    <Truck size={13} /> {c.transporterName || "-"}
                  </div>
                </td>

                <td>
                  <div className="cm-name-sm">{c.items?.length ?? 0} items</div>
                  <div className="cm-sub">Total qty {totalQty(c.items)}</div>
                </td>

                <td>
                  <DocumentStatus value={c.status} options={CHALLAN_STATUSES}
                    className={`cm-badge dc-status ${statusClass(c.status)}`}
                    label={`Change status for ${c.challanNumber}`} busy={saving}
                    onChange={c.status === "Draft" || c.status === "Cancelled" ? (status) => onStatusChange(c, status) : undefined} />
                </td>

                <td>
                  <div className="cm-actions">
                    <Link className="cm-icon-btn" title="View / Print"
                      aria-label={`View delivery challan ${c.challanNumber}`}
                      to={`/delivery-challans/${encodeURIComponent(c._id)}/document`}
                      target="_blank" rel="noopener">
                      <Eye size={16} />
                    </Link>
                    <button className="cm-icon-btn" title="Edit" onClick={() => onEdit(c)}>
                      <Pencil size={16} />
                    </button>
                    <button
                      className="cm-icon-btn danger"
                      title="Delete"
                      onClick={() => onDelete(c)}
                    >
                      <Trash2 size={16} />
                    </button>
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
