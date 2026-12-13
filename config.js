// Configuração central. Quase tudo pode ser trocado por variável de ambiente.
module.exports = {
  PORT: +process.env.PORT || 3000,
  ROUND_SECONDS: +process.env.ROUND_SECONDS || 150, // duração da partida
  MIN_PLAYERS: +process.env.MIN_PLAYERS || 2,       // mínimo para iniciar
  MAX_PLAYERS: +process.env.MAX_PLAYERS || 16,      // por sala
  LOBBY_COUNTDOWN: 10, GRACE: 6, END_SECONDS: 8,
  WORLD: 3200, TICK: 30, SNAP_EVERY: 2,             // 30 ticks/s, 15 snapshots/s
  RECONNECT_MS: 25000,
  HUMAN_SPEED: 165, HUMAN_SPRINT: 235, ZOMBIE_SPEED: 182,
  INFECT_TIME: 2.5, STUN_TIME: 1.6,
};
