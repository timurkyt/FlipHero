import {createRoot} from 'react-dom/client';
import App from './App';
import {LuckyBreak} from './lucky/LuckyBreak';
import './index.css';

const classic = new URLSearchParams(location.search).has('classic');
createRoot(document.getElementById('root')!).render(classic ? <App /> : <LuckyBreak />);
