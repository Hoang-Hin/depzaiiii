import { createRoot } from 'react-dom/client';
import gsap from 'gsap';
import App from './App';
import TaiwanTour from './components/TaiwanTour';
import './styles/app.css';
import './styles/zh-hant.css';

// optional elements (steam, missing layers) may be absent per dish
gsap.config({ nullTargetWarn: false });
if (import.meta.env.DEV) (window as unknown as { __gsap: typeof gsap }).__gsap = gsap; // test hook (dev only)

const explorer = new URLSearchParams(window.location.search).get('view') === 'explorer';
if (!explorer) document.documentElement.classList.add('tv-document');
createRoot(document.getElementById('root')!).render(explorer ? <App /> : <TaiwanTour />);
