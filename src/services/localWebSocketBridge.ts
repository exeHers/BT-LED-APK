type MessageHandler = (payload: string) => void;

export class LocalWebSocketBridge {
  private socket: WebSocket | null = null;

  start(url = "ws://127.0.0.1:8765", onMessage?: MessageHandler) {
    this.stop();
    this.socket = new WebSocket(url);
    this.socket.onmessage = (event) => onMessage?.(String(event.data));
  }

  send(message: string) {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
    this.socket.send(message);
  }

  stop() {
    if (!this.socket) return;
    this.socket.close();
    this.socket = null;
  }
}
