import type { LoginRequest, LoginResponse } from "./authTypes";

export async function loginRequest(data: LoginRequest): Promise<LoginResponse> {
  if (data.username === "admin" && data.password === "admin123") {
    return {
      token: "demo-token-123",
      user: { id: 1, username: "admin", name: "Administrator", role: "ADMIN" },
    };
  }
  throw new Error("Invalid username or password");
}
