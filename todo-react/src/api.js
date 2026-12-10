import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      window.dispatchEvent(new Event("auth-expired"));
    }
    return Promise.reject(err);
  },
);

export const login = (email, password) =>
  api.post("/auth/login", { email, password });
export const register = (email, password) =>
  api.post("/auth/register", { email, password });

export const fetchTasks = (search = "", signal) =>
  api.get("/tasks", { params: search ? { search } : {}, signal });
export const addTask = (task) => api.post("/tasks", task);
export const updateTask = (id, updated) => api.put(`/tasks/${id}`, updated);
export const deleteTask = (id) => api.delete(`/tasks/${id}`);
export const addSubtask = (id, title) => api.post(`/tasks/${id}/subtasks`, { title });
export const updateSubtask = (id, subId, done) => api.patch(`/tasks/${id}/subtasks/${subId}`, { done });
export const deleteSubtask = (id, subId) => api.delete(`/tasks/${id}/subtasks/${subId}`);
export const fetchCatalog = (kind, signal) => api.get(`/${kind}`, { signal });
export const saveCatalogItem = (kind, id, name) => id
  ? api.patch(`/${kind}/${id}`, { name })
  : api.post(`/${kind}`, { name });
export const deleteCatalogItem = (kind, id) => api.delete(`/${kind}/${id}`);
