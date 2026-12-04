import { isAxiosError } from "axios";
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
  getAll: async (proformas = false): Promise<Invoice[]> => {
    try {
      return pickList(await api.get(proformas ? "/invoices/proformas" : "/service-bills"));
    } catch (error) {
      if (proformas && isAxiosError(error) && (error.response?.status === 404 ||
        (error.response?.status === 400 && error.response.data?.message === "Invalid Service Bill ID"))) {
        throw new Error("This backend does not have the Proforma Invoice routes. Restart it with the latest ERP backend build.");
      }
      throw error;
    }
  },

  getById: async (id: string): Promise<Invoice> =>
    pickOne(await api.get(`/service-bills/${id}`)),

  create: async (payload: InvoicePayload): Promise<Invoice> => {
    // leave empty references out on create
    const body: Partial<InvoicePayload> = { ...payload };
    if (!body.deliveryChallan) delete body.deliveryChallan;
    if (!body.serviceReport) delete body.serviceReport;
    return pickOne(await api.post("/invoices/proformas", body));
  },
  convert: async (id: string): Promise<Invoice> =>
    pickOne(await api.post(`/invoices/proformas/${id}/convert`)),

  // null clears a reference
  update: async (id: string, payload: Partial<InvoicePayload>): Promise<Invoice> =>
    pickOne(await api.put(`/service-bills/${id}`, payload)),

  remove: async (id: string): Promise<void> => {
    await api.delete(`/service-bills/${id}`);
  },
};
