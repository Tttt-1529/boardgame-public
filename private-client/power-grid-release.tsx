import '../app/table-presence.css';
import '../public/room-hub-client.mjs';
import '../app/game-layout.css';
import '../app/globals.css';
import '../app/fcm.css';
import '../app/lobby.css';
import '../app/table-polish.css';
import {createRoot} from 'react-dom/client';
import {PlayerProfile} from '../app/player-profile';
import GamesNav from '../app/games-nav';
import PowerGrid from '../app/power-grid/play';

document.documentElement.dataset.gameLayout='clean';
createRoot(document.getElementById('root')!).render(
  <PlayerProfile><GamesNav/><PowerGrid/></PlayerProfile>
);
