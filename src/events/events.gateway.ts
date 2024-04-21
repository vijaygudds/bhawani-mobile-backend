import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

@WebSocketGateway({
    cors: {
        origin: '*', // Adjust this to match your frontend's origin for security
    },
})
export class EventsGateway {
    @WebSocketServer()
    server: Server;

    sendClosingEvent(message: string) {
        this.server.emit('closingEvent', message);
    }
}
