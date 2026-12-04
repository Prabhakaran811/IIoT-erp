import api from "../../services/api";
import type { Customer } from "../customers/customerTypes";

export type BillReferences = Record<"Project" | "Delivery challan" | "Customer PO" | "Service report", string>;
export interface BillItem {
  description: string;
  sac: string;
  quantity: string;
  unit: string;
  rate: string;
}
export interface BillInput {
  customer: string;
  project?: string | null;
  deliveryChallan?: string | null;
  serviceReport?: string | null;
  billDate: string;
  terms: string;
  dueDate: string;
  references: BillReferences;
  notes: string;
  discount?: string;
  gstRate?: string;
  items: BillItem[];
}
type BillSnapshot = Pick<Customer, "customerLegalName"> & Partial<Pick<Customer, "billingAddress" | "gstin" | "gstState" | "stateCode">>;
export interface BillSummary {
  _id: string;
  number: string;
  billDate: string;
  status: "Draft";
  customerSnapshot: BillSnapshot;
  subtotalPaise: number;
  charges?: { grandTotalPaise: number };
}
export interface SavedBill extends BillInput, BillSummary {
  financialYear: string;
  charges?: {
    grandTotalPaise: number;
    discountPaise: number;
    gstRate: number;
    taxablePaise: number;
    cgstPaise: number;
    sgstPaise: number;
    roundOffPaise: number;
  };
  items: (BillItem & { amountPaise: number })[];
}

const path = "/service-bill-documents";
export const serviceBillDocumentApi = {
  async list() {
    return (await api.get<{ data: BillSummary[] }>(path)).data.data;
  },
  async get(id: string) {
    return (await api.get<{ data: SavedBill }>(`${path}/${id}`)).data.data;
  },
  async save(input: BillInput, id?: string) {
    const response = id
      ? await api.put<{ data: SavedBill }>(`${path}/${id}`, input)
      : await api.post<{ data: SavedBill }>(path, input);
    return response.data.data;
  },
};
