import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/anek-latin/wdth.css';
import './styles.css';
import { App } from './App';
import { Privacy, Terms } from './components/Legal';

const path = location.pathname.replace(/\/$/, '');
const page = path === '/privacy-policy' ? <Privacy /> : path === '/terms-of-service' ? <Terms /> : <App />;

createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>);
