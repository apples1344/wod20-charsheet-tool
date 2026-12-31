/** send.js: takes a finished roll to the others in the room, or to the Storyteller alone. */
import OBR from './obr.js';
import { seal, ROLL, PUBLIC_KEY } from './message.js';

/** What went wrong, in words for the player, or nothing. */
export async function sendRoll(entry) {
  try {
    if (entry.sees === 'all') await OBR.broadcast.sendMessage(ROLL, entry, { destination: 'REMOTE' });
    if (entry.sees === 'gm') {
      const to = (await OBR.party.getPlayers()).filter(p => p.role === 'GM' && typeof p.metadata?.[PUBLIC_KEY] === 'string').map(p => ({ connectionId: p.connectionId, key: p.metadata[PUBLIC_KEY] }));
      const locked = to.length ? await seal(entry, to) : null;
      if (!locked) return 'No Storyteller is in the room now, so only you see this roll.';
      await OBR.broadcast.sendMessage(ROLL, locked, { destination: 'REMOTE' });
    }
    return '';
  } catch (e) { return 'The others did not get this roll. Check your connection.'; }
}
