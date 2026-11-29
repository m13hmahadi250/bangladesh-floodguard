/**
 * Browser entry point. The #relief route opens the six-mission convoy simulation. Other routes mount React for menus and the village scene.
 */
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './atlas.css';

if (location.hash === '#relief') {
  const host = document.getElementById('root')!;
  host.innerHTML = '<section class="atlas-loading" role="status"><div><small>RIVER ATLAS OF BANGLADESH</small><h1>FLOODGUARD</h1><p>Opening the expedition chart…</p><progress aria-label="Loading mission"></progress></div></section>';
  import('./relief').then((m) => m.startRelief(document.getElementById('root')!));
} else createRoot(document.getElementById('root')!).render(<App />);
