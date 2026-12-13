const express = require('express'), http = require('http'), path = require('path');
const { Server } = require('socket.io');
const C = require('./config'), M = require('./server/rooms');

const app = express();
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));
app.get('/health', (q, s) => s.send('ok'));

const srv = http.createServer(app);
const io = new Server(srv, { pingInterval: 10000, pingTimeout: 15000, maxHttpBufferSize: 1e4, perMessageDeflate: { threshold: 1024 } });

io.on('connection', sock => {
  sock.emit('online', io.engine.clientsCount);
  sock.on('join', d => M.join(io, sock, d && typeof d === 'object' ? d : {}));
  sock.on('in', d => M.input(sock, d));
  sock.on('shoot', a => M.act(sock, 'shoot', a));
  sock.on('build', a => M.act(sock, 'build', a));
  sock.on('leave', () => M.leave(sock, true));
  sock.on('disconnect', () => M.leave(sock, false));
});
setInterval(() => io.emit('online', io.engine.clientsCount), 3000);

srv.listen(C.PORT, () => console.log('BALDZOMBIES rodando em http://localhost:' + C.PORT));
