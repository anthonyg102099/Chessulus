import Peer, { DataConnection } from 'peerjs';

export class MultiplayerManager {
  private peer: Peer;
  private connection: DataConnection | null = null;
  private onMessage: (data: any) => void;
  private onStatusChange: (status: string) => void;

  constructor(
    onMessage: (data: any) => void,
    onStatusChange: (status: string) => void
  ) {
    this.peer = new Peer();
    this.onMessage = onMessage;
    this.onStatusChange = onStatusChange;

    this.peer.on('open', (id) => {
      this.onStatusChange(`ID: ${id}`);
    });

    this.peer.on('connection', (conn) => {
      if (this.connection) {
        conn.close();
        return;
      }
      this.setupConnection(conn);
    });
  }

  public connectToPeer(peerId: string) {
    const conn = this.peer.connect(peerId);
    this.setupConnection(conn);
  }

  private setupConnection(conn: DataConnection) {
    this.connection = conn;
    conn.on('open', () => {
      this.onStatusChange('CONNECTED');
    });
    conn.on('data', (data) => {
      this.onMessage(data);
    });
    conn.on('close', () => {
      this.onStatusChange('DISCONNECTED');
      this.connection = null;
    });
    conn.on('error', (err) => {
      console.error('Peer error:', err);
    });
  }

  public send(data: any) {
    if (this.connection && this.connection.open) {
      this.connection.send(data);
    }
  }

  public getPeerId() {
    return this.peer.id;
  }
}
