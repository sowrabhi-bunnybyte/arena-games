// ════════════════════════════════════════════════════════════
// GAME DEFINITIONS
// ════════════════════════════════════════════════════════════
export const GAMES = [
  { id:'reaction',  title:'Reaction',       subtitle:'Latency Test',     desc:'Click the moment the signal fires. Fastest reflexes win.', accent:'#e8d5b0' },
  { id:'angle',     title:'Angle Copy',     subtitle:'Precision Match',  desc:'Study the angle shown, then recreate it as precisely as possible.', accent:'#c49a5a' },
  { id:'position',  title:'Position Match', subtitle:'Memory Dots',      desc:'Memorize dot positions in 3 seconds. Mark every single one.', accent:'#c94040' },
  { id:'timeguess', title:'Time Guess',     subtitle:'Stopwatch',        desc:'Hold the button for exactly the target duration. Closest wins.', accent:'#5cb88a' },
  { id:'oddone',    title:'Odd One Wins',   subtitle:'Unique Answer',    desc:'Name something in the category. Be the only one who said it.', accent:'#7b7bff' },
  { id:'numguess',  title:'Guess Number',   subtitle:'6-Digit Code',     desc:'The system hides a 6-digit number. Find it first using hints.', accent:'#e8d5b0' },
  { id:'maze',      title:'Invisible Maze', subtitle:'Dark Navigation',  desc:'Navigate through a maze you cannot see. Walls flash on collision.', accent:'#5cb88a' },
  { id:'typing',    title:'Typing Master',  subtitle:'Speed & Accuracy', desc:'Type the word as fast as you can. Any mistake resets the word.', accent:'#c49a5a' },
];

export const state = {
  gameId: null,
  roomCode: null,
  playerName: null,
  isHost: false,
  players: [],
  roundData: {},
  phase: 'lobby',
  round: 0,
  totalRounds: 5,
  scores: {},
  _lastAction: null,
};

export function resetState() {
  state.gameId = null;
  state.roomCode = null;
  state.playerName = null;
  state.isHost = false;
  state.players = [];
  state.roundData = {};
  state.phase = 'lobby';
  state.round = 0;
  state.totalRounds = 5;
  state.scores = {};
  state._lastAction = null;
}