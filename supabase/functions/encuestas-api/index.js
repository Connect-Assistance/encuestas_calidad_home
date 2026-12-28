// Punto de entrada de la función Edge "encuestas-api" (Deno). Toda la lógica está en app.js.
import { createClient } from '@supabase/supabase-js';
import { config, requireConfig } from '../_shared/config.js';
import { createVerifier } from './auth.js';
import { createStore } from './store.js';
import { createHandler } from './app.js';

requireConfig(['supabaseUrl', 'supabaseServiceKey']);
const client = createClient(config.supabaseUrl, config.supabaseServiceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const handler = createHandler({
  store: createStore(client),
  verify: createVerifier({ projectId: config.firebaseProjectId, allowedDomain: config.allowedDomain }),
});
Deno.serve(handler);
