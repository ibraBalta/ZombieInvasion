import './style.css';
import { cgSDK } from './sdk/CrazyGamesManager.js';
import { Game } from './game/Game.js';

async function bootstrap() {
    await cgSDK.init();
    new Game();
}

bootstrap();