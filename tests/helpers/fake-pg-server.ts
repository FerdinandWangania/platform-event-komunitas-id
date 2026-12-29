import { createServer, type AddressInfo, type Server } from "node:net";

/**
 * Server TCP palsu yang meniru handshake PostgreSQL, lalu membalas
 * ErrorResponse yang memuat password dan URL. Dipakai untuk membuktikan
 * redaksi: koneksi ke port tertutup tidak pernah menggemakan password.
 */
export async function startCredentialEchoServer(secrets: {
  password: string;
  url: string;
}): Promise<{ port: number; close: () => Promise<void> }> {
  const server: Server = createServer((socket) => {
    let replied = false;
    socket.on("error", () => undefined);
    socket.on("data", (chunk) => {
      if (socket.destroyed || replied) {
        return;
      }
      if (isSslRequest(chunk)) {
        socket.write("N");
        return;
      }

      replied = true;
      const message = `password authentication failed for user platform password=${secrets.password} url=${secrets.url}`;
      socket.write(pgErrorResponse(message));
      socket.end();
    });
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const address = server.address() as AddressInfo;
  return {
    port: address.port,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

function isSslRequest(chunk: Buffer): boolean {
  return chunk.length >= 8 && chunk.readInt32BE(4) === 80877103;
}

function pgErrorResponse(message: string): Buffer {
  const fields = Buffer.concat([
    Buffer.from("S"),
    Buffer.from("FATAL\0"),
    Buffer.from("C"),
    Buffer.from("28P01\0"),
    Buffer.from("M"),
    Buffer.from(`${message}\0`),
    Buffer.from([0]),
  ]);
  const length = Buffer.alloc(4);
  length.writeInt32BE(fields.length + 4);
  return Buffer.concat([Buffer.from("E"), length, fields]);
}
