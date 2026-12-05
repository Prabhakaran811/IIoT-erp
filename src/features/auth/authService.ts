import type { LoginRequest, LoginResponse } from "./authTypes";
import api from "../../services/api";

export async function loginRequest(data: LoginRequest): Promise<LoginResponse> {
  return (await api.post<LoginResponse>("/auth/login", data)).data;
}
