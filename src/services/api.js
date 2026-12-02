// src/services/api.js corregido
const API_URL = "https://nutriscan-backend-pl84.onrender.com";

const safeFetch = async (endpoint, options = {}) => {
  try {
    // CORRECCIÓN: Usar el endpoint y las options pasadas por parámetro
    const response = await fetch(`${API_URL}${endpoint}`, options);
    const rawText = await response.text();

    if (!response.ok) {
      console.error(`Error HTTP ${response.status}:`, rawText);
      return { success: false, message: `Error del servidor (${response.status})` };
    }

    try {
      return JSON.parse(rawText);
    } catch (e) {
      console.error('El backend no devolvió JSON:', rawText);
      return { success: false, message: 'Respuesta no válida del servidor' };
    }
  } catch (error) {
    console.error('Error de red/conexión:', error);
    return { success: false, message: 'No se pudo conectar con el servidor' };
  }
};

export const getCategorias = () => safeFetch('/categorias');
export const getRanking = (cat = '') => safeFetch(`/ranking?categoria=${cat}`);
export const getHistorial = () => safeFetch('/historial');
export const scanProductImage = (base64Image) => 
  safeFetch('/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: base64Image }),
  });