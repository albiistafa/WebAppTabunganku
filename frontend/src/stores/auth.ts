import { defineStore } from "pinia";
import { ref } from "vue";
import * as authApi from "@/api/auth";
import type { User } from "@/api/types";

export const useAuthStore = defineStore("auth", () => {
  const user = ref<User | null>(JSON.parse(localStorage.getItem("user") ?? "null"));

  async function login(email: string, password: string) {
    const { token, user: u } = await authApi.login(email, password);
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(u));
    user.value = u;
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    user.value = null;
  }

  return { user, login, logout };
});
