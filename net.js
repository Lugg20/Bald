const Net = {
  s: io({ transports: ['websocket', 'polling'], reconnectionDelayMax: 3000 }),
  on(e, f) { this.s.on(e, f); },
  send(e, d) { this.s.emit(e, d); },
  join(d) { this.s.emit('join', d); },
};
