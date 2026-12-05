import { createSlice } from "@reduxjs/toolkit";
import { loginThunk } from "./authThunks";
import type { AuthState, LoginResponse } from "./authTypes";

const saved = localStorage.getItem("auth");
let parsed: LoginResponse | null = null;
if (saved) {
  try {
    const existing: LoginResponse = JSON.parse(saved);
    if (typeof existing?.token === "string" && existing.token.split(".").length === 3) parsed = existing;
    else localStorage.removeItem("auth");
  } catch {
    localStorage.removeItem("auth");
  }
}

const initialState: AuthState = {
  user: parsed?.user ?? null,
  token: parsed?.token ?? null,
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logout(state) {
      state.user = null;
      state.token = null;
      localStorage.removeItem("auth");
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginThunk.pending, (s) => {
        s.loading = true;
        s.error = null;
      })
      .addCase(loginThunk.fulfilled, (s, a) => {
        s.loading = false;
        s.user = a.payload.user;
        s.token = a.payload.token;
        localStorage.setItem("auth", JSON.stringify(a.payload));
      })
      .addCase(loginThunk.rejected, (s, a) => {
        s.loading = false;
        s.error = a.payload ?? "Login failed";
      });
  },
});

export const { logout } = authSlice.actions;
export default authSlice.reducer;
