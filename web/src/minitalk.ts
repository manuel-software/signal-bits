// A faithful port of the C client and server protocol. The client sends each byte as 8
// signals, most significant bit first: SIGUSR1 for 0, SIGUSR2 for 1, then a NUL
// byte to end the message. After every bit the server answers (SIGUSR1, or
// SIGUSR2 after the final NUL) and the client waits for that answer before the
// next bit. Server.handle mirrors receive_bit in srcs/server.c.

export type Sig = "SIGUSR1" | "SIGUSR2";
export type Pulse = { sig: Sig; bit: 0 | 1; byte: number; byteIndex: number; bitIndex: number };

/** What ./client <pid> "<message>" sends: its UTF-8 bytes, then NUL. */
export function encode(message: string): Pulse[] {
  const bytes = [...new TextEncoder().encode(message), 0];
  const out: Pulse[] = [];
  bytes.forEach((byte, byteIndex) => {
    for (let b = 0; b < 8; b++) {
      const bit = ((byte >> (7 - b)) & 1) as 0 | 1;
      out.push({ sig: bit ? "SIGUSR2" : "SIGUSR1", bit, byte, byteIndex, bitIndex: b });
    }
  });
  return out;
}

/** receive_bit from srcs/server.c: shift in a bit; every 8 bits append the byte, or print the line on NUL (an empty message prints an empty line). */
export class Server {
  bits = 0;
  c = 0;
  buffer: number[] = [];
  printed: string[] = [];
  handle(sig: Sig): { byte?: number; line?: string } {
    this.bits++;
    this.c = (this.c << 1) & 0xff;
    if (sig === "SIGUSR2") this.c++;
    if (this.bits < 8) return {};
    const byte = this.c;
    let line: string | undefined;
    if (byte) this.buffer.push(byte);
    else {
      line = new TextDecoder().decode(Uint8Array.from(this.buffer));
      this.printed.push(line);
      this.buffer = [];
    }
    this.c = 0;
    this.bits = 0;
    return { byte, line };
  }
  get partial() { return new TextDecoder().decode(Uint8Array.from(this.buffer)); }
}

/**
 * Without the acknowledgement, a client fires signals on a timer. If two of
 * the same signal are pending before the handler runs, the kernel merges them
 * into one: a bit disappears and every later byte is shifted. `deliver` models
 * that: each pulse is lost with probability `lossRate` when it is the same
 * signal as the previous one. With ack, nothing is lost.
 */
export function deliver(pulses: Pulse[], ack: boolean, lossRate: number, rnd = Math.random): (Pulse & { lost: boolean })[] {
  return pulses.map((p, i) => ({ ...p, lost: !ack && i > 0 && pulses[i - 1].sig === p.sig && rnd() < lossRate }));
}
