/** ruler.js: open for a moment, as large as Owlbear allows, to tell Botch how large the screen is. */
import { pagesIn, tell } from '../assets/js/window-link.js';

const say = () => pagesIn(window.top).forEach(w => tell(w, { t: 'room', w: innerWidth, h: innerHeight }));
requestAnimationFrame(() => requestAnimationFrame(say));
setTimeout(say, 250);
