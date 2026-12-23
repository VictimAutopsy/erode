/* Which version this is, and what came with it. Each one sent out gets the next number and a few plain lines here (see tools/send.sh). */
const VERSION = 3, SHELL = 1, NEWS = { // SHELL: the desktop program it needs (desktop/update.js); raise it only when an older one cannot run this
  3: ['The map is no longer a page. Press View, or Tab on the keyboard, and his eye throws the valley on the ground beside him.', 'It only shows the land he has seen. The further you walk, the more of it appears.', 'Move it, turn it, look closer, and set a mark to walk to.', 'It works at home too, so you can plan a trip before you leave.', 'He no longer sinks into the ground on hills, near cliffs and indoors.'],
  2: ['Closing the game in the middle of a trip no longer muddles the shelves: what he comes home with is counted right.'],
  1: ['The game now fetches new versions by itself. You never have to download it again.', 'Press B, or I on the keyboard, to see and sort everything he carries.', 'Sharper on a bigger screen, and you can choose the resolution yourself on the pause screen.', 'The loot is different on every trip.']
};
