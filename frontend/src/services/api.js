// =====================================================================
// SERVICIO API — Axios centralizado con JWT y manejo de errores
// =====================================================================

import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  timeout: 30000 // 30s para dar margen a la generacion de PDF (RNF-007)
});

// Inyecta el token JWT en cada peticion
api.interceptors.request.use(config => {
  const token = localStorage.getItem('ups_token');
  if (token) {
    config.headers.Authorization = 'Bearer ' + token;
  }
  return config;
});

// Si recibe 401, limpia la sesion y redirige a login
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('ups_token');
      localStorage.removeItem('ups_usuario');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ---------- Helpers por modulo ----------

export const authAPI = {
  login: (usuario, password, rol_solicitado) =>
    api.post('/auth/login', { usuario, password, rol_solicitado }),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout')
};

export const usersAPI = {
  listar:        ()               => api.get('/users'),
  crear:         (data)           => api.post('/users', data),
  editar:        (id, data)       => api.put(`/users/${id}`, data),
  cambiarEstado: (id, activo)     => api.patch(`/users/${id}/status`, { activo })
};

export const upsAPI = {
  listar:        (soloActivos = false) => api.get('/ups', { params: { solo_activos: soloActivos } }),
  obtener:       (id)         => api.get(`/ups/${id}`),
  crear:         (data)       => api.post('/ups', data),
  editar:        (id, data)   => api.put(`/ups/${id}`, data),
  cambiarEstado: (id, activo) => api.patch(`/ups/${id}/status`, { activo }),
  historial:     (id)         => api.get(`/ups/${id}/history`)
};

export const reportsAPI = {
  listar:        (filtros = {}) => api.get('/reports', { params: filtros }),
  obtener:       (id)           => api.get(`/reports/${id}`),
  crear:         (data)         => api.post('/reports', data),
  actualizar:    (id, data)     => api.put(`/reports/${id}`, data),
  cambiarEstado: (id, estado)   => api.patch(`/reports/${id}/estado`, { estado }),
  stats:         ()             => api.get('/reports/dashboard/stats')
};

export const checklistAPI = {
  obtener:           ()            => api.get('/checklist'),
  obtenerAdmin:      ()            => api.get('/checklist/admin'),
  crearItem:         (data)        => api.post('/checklist/items', data),
  editarItem:        (id, data)    => api.put(`/checklist/items/${id}`, data),
  eliminarItem:      (id)          => api.delete(`/checklist/items/${id}`),
  guardarRespuestas: (data)        => api.post('/checklist/responses', data),
  obtenerRespuestas: (reporteId)   => api.get(`/checklist/responses/${reporteId}`)
};

export const photosAPI = {
  subirBase64: (data)      => api.post('/photos/base64', data),
  listar:      (reporteId) => api.get(`/photos/${reporteId}`),
  eliminar:    (id)        => api.delete(`/photos/${id}`),
  subirArchivo: (formData) => api.post('/photos/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
};

export const signaturesAPI = {
  guardar:  (data)      => api.post('/signatures', data),
  listar:   (reporteId, incluirImagen = false) =>
                           api.get(`/signatures/${reporteId}`, { params: { incluir_imagen: incluirImagen } }),
  eliminar: (id)        => api.delete(`/signatures/${id}`)
};

export const pdfAPI = {
  descargar: (reporteId) => api.get(`/pdf/${reporteId}`, { responseType: 'blob' }),
  urlPreview: (reporteId) => {
    const token = localStorage.getItem('ups_token');
    const base = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/api$/, '');
    return `${base}/api/pdf/${reporteId}/preview?token=${token}`;
  }
};

// Base del servidor para servir archivos estaticos (fotos)
export const serverBase = () =>
  (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/api$/, '');

export default api;
