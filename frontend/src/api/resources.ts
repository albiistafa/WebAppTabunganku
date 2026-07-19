import { api } from "./client";

// ponytail: one factory instead of hand-writing list/create/update/delete
// four times over — education-levels, classes, parents, users are all the
// same shape of endpoint.
export function crudApi<T>(resource: string) {
  return {
    list: () => api.get<T[]>(`/${resource}`),
    create: (data: Record<string, unknown>) => api.post<T>(`/${resource}`, data),
    update: (id: string, data: Record<string, unknown>) => api.patch<T>(`/${resource}/${id}`, data),
    remove: (id: string) => api.delete<void>(`/${resource}/${id}`),
  };
}
