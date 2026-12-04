import api from "../../services/api";
import type { Invoice, InvoicePayload } from "./invoiceTypes";

/* eslint-disable @typescript-eslint/no-explicit-any */
const pickOne = (res: any): Invoice =>
  res.data?.data ?? res.data?.bill ?? res.data?.serviceBill ?? res.data;

const pickList = (res: any): Invoice[] => {
  const d = res.data;
  if (Array.isArray(d)) return d;
  return d?.data ?? d?.bills ?? d?.serviceBills ?? [];
};

export const invoiceApi = {
  getAll: async (): Promise<Invoice[]> => pickList(await api.get("/service-bills")),

  getById: async (id: string): Promise<Invoice> =>
    pickOne(await api.get(`/service-bills/${id}`)),

  create: async (payload: InvoicePayload): Promise<Invoice> => {
    // leave empty references out on create
    const body: Partial<InvoicePayload> = { ...payload };
    if (!body.deliveryChallan) delete body.deliveryChallan;
    if (!body.serviceReport) delete body.serviceReport;
    return pickOne(await api.post("/service-bills", body));
  },

  // null clears a reference
  update: async (id: string, payload: Partial<InvoicePayload>): Promise<Invoice> =>
    pickOne(await api.put(`/service-bills/${id}`, payload)),

  remove: async (id: string): Promise<void> => {
    await api.delete(`/service-bills/${id}`);
  },
};