import { key } from './model.mjs';

let saved;
try { saved = localStorage.getItem(key + '.theme'); } catch { /* Follow the system preference. */ }
if (['light', 'dark'].includes(saved)) document.documentElement.dataset.theme = saved;
