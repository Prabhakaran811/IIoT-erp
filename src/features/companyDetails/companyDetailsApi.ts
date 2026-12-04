import api from "../../services/api";
import { company, type CompanyDetails } from "../../utils/companyDetails";

export const companyDetailsApi = {
  async get(): Promise<CompanyDetails | null> {
    return (await api.get<{ data: CompanyDetails | null }>("/company-details")).data.data;
  },
  async forDocument(): Promise<CompanyDetails> {
    return await companyDetailsApi.get() ?? company;
  },
  async save(details: CompanyDetails, key: string): Promise<CompanyDetails> {
    return (await api.put<{ data: CompanyDetails }>("/company-details", details, {
      headers: { "X-Company-Admin-Key": key },
    })).data.data;
  },
  async reset(key: string): Promise<void> {
    await api.delete("/company-details", { headers: { "X-Company-Admin-Key": key } });
  },
};
