import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { config } from './src/config.js';
import { registerChatHandlers } from './src/socket/chatHandlers.js';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: config.maxPayloadBytes });

app.use(express.static(path.join(rootDir, 'public')));
app.use('/shared', express.static(path.join(rootDir, 'shared')));

registerChatHandlers(io);

server.listen(config.port, () => {
    console.log(`Servidor corriendo en http://localhost:${config.port}`);
    console.log('Medidas de seguridad activas:');
    console.log(`   - Rate limiting: ${config.messageRateLimit.max} mensajes cada ${config.messageRateLimit.windowMs / 1000} segundos`);
    console.log('   - Validación de nombres y mensajes (shared/validation.js)');
    console.log(`   - Tamaño máximo de paquete: ${config.maxPayloadBytes / 1024} KB`);
    console.log('   - Filtro de palabras ofensivas');
    console.log('   - Prevención de XSS');
    console.log('   - Logs de auditoría');
});
