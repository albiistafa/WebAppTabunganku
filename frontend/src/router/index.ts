import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import type { UserRole } from "@/api/types";

const yayasanRoles: UserRole[] = ["yayasan", "super_admin"];

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", redirect: "/dashboard" },
    { path: "/login", component: () => import("@/views/LoginView.vue") },
    { path: "/dashboard", component: () => import("@/views/DashboardView.vue"), meta: { auth: true } },

    // parent
    { path: "/parent/students/:id/transactions", component: () => import("@/views/parent/TransactionsView.vue"), meta: { auth: true, roles: ["parent"] } },
    { path: "/parent/students/:id/withdraw", component: () => import("@/views/parent/WithdrawView.vue"), meta: { auth: true, roles: ["parent"] } },
    { path: "/parent/students/:id/topup", component: () => import("@/views/parent/TopupView.vue"), meta: { auth: true, roles: ["parent"] } },

    // admin_tabungan (+ reports shared with yayasan/super_admin)
    { path: "/admin/deposit", component: () => import("@/views/admin/DepositFormView.vue"), meta: { auth: true, roles: ["admin_tabungan"] } },
    { path: "/admin/reports", component: () => import("@/views/admin/ReportsView.vue"), meta: { auth: true, roles: ["admin_tabungan", ...yayasanRoles] } },

    // yayasan (+ super_admin)
    { path: "/yayasan/education-levels", component: () => import("@/views/yayasan/EducationLevelsView.vue"), meta: { auth: true, roles: yayasanRoles } },
    { path: "/yayasan/classes", component: () => import("@/views/yayasan/ClassesView.vue"), meta: { auth: true, roles: yayasanRoles } },
    { path: "/yayasan/students", component: () => import("@/views/yayasan/StudentsView.vue"), meta: { auth: true, roles: yayasanRoles } },
    { path: "/yayasan/barcodes", component: () => import("@/views/yayasan/BarcodeCardsView.vue"), meta: { auth: true, roles: yayasanRoles } },
    { path: "/yayasan/parents", component: () => import("@/views/yayasan/ParentsView.vue"), meta: { auth: true, roles: yayasanRoles } },

    // super_admin only
    { path: "/superadmin/users", component: () => import("@/views/superadmin/UsersView.vue"), meta: { auth: true, roles: ["super_admin"] } },
    { path: "/superadmin/logs", component: () => import("@/views/superadmin/LogsView.vue"), meta: { auth: true, roles: ["super_admin"] } },
  ],
});

router.beforeEach((to) => {
  const auth = useAuthStore();
  if (to.meta.auth && !auth.user) return "/login";
  const roles = to.meta.roles as UserRole[] | undefined;
  if (roles && !roles.includes(auth.user!.role)) return "/dashboard";
});

export default router;
