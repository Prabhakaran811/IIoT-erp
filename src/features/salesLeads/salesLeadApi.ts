import api from "../../services/api";

export interface SalesLeadInput {
  companyName: string;
  contactPerson: string;
  designation: string;
  phoneNumber: string;
  status: string;
}
export interface SalesLead extends SalesLeadInput {
  _id: string;
}
export interface SalesLeadPage {
  data: SalesLead[];
  total: number;
  page: number;
  pageSize: number;
}

const config = (key: string) => ({ headers: { "X-Company-Admin-Key": key } });
const path = "/sales-leads";

export const salesLeadApi = {
  async list(key: string, page: number, search: string, signal: AbortSignal) {
    return (await api.get<SalesLeadPage>(path, { ...config(key), params: { page, search }, signal })).data;
  },
  async save(key: string, input: SalesLeadInput, id?: string) {
    return id ? api.put(`${path}/${id}`, input, config(key)) : api.post(path, input, config(key));
  },
  async remove(key: string, id: string) {
    await api.delete(`${path}/${id}`, config(key));
  },
};
