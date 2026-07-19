import { api } from "./client";
import type { User } from "./types";

export const login = (email: string, password: string) =>
  api.post<{ token: string; user: User }>("/auth/login", { email, password });

export const logout = () => api.post<void>("/auth/logout");

export const me = () => api.get<User>("/auth/me");
