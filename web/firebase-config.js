// Configuración PÚBLICA del cliente web de Firebase (no es un secreto: la seguridad la dan las reglas
// de Auth y la verificación del token en el backend). Mismo proyecto de Firebase que los demás paneles de Connect.
export const firebaseConfig = {
  apiKey: 'AIzaSyBTmyIHAAee68KRiMmthNUue5ayVvWU-3s',
  authDomain: 'kai-academy-connect.firebaseapp.com',
  projectId: 'kai-academy-connect',
  storageBucket: 'kai-academy-connect.firebasestorage.app',
  messagingSenderId: '863425225087',
  appId: '1:863425225087:web:1925e349939f6ae9087a4a',
};
export const ALLOWED_DOMAIN = 'connect.inc'; // solo cuentas de este dominio
export const APP_URL = './app.html';         // pantalla a la que se entra tras iniciar sesión
export const LOGIN_URL = './login.html';
export const API_URL = 'https://odgghzesdnezjjdjogjo.supabase.co/functions/v1/encuestas-api';
export const SESION_MAX_HORAS = 12; // al superarlo se pide volver a entrar y se registra el vencimiento
export const VERSION = 'v0.3.0';
