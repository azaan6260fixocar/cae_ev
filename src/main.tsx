import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {initNativeMobile} from './lib/capacitor';
import './index.css';

initNativeMobile();

createRoot(document.getElementById('root')!).render(<App />);

