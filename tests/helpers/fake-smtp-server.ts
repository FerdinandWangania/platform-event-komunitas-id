import { createServer, type Server, type Socket } from "node:net";

export type CapturedSmtpMessage = {
  from: string;
  to: string[];
  raw: string;
};

export type FakeSmtpServer = {
  host: string;
  port: number;
  messages: CapturedSmtpMessage[];
  close: () => Promise<void>;
};

/**
 * Server SMTP minimal untuk unit test. Tidak membuka koneksi ke internet.
 */
export async function startFakeSmtpServer(): Promise<FakeSmtpServer> {
  const messages: CapturedSmtpMessage[] = [];
  const sockets = new Set<Socket>();
  const server: Server = createServer((socket) => {
    sockets.add(socket);
    socket.setEncoding("utf8");
    socket.write("220 fake-smtp ESMTP\r\n");

    let buffer = "";
    let inData = false;
    let dataLines: string[] = [];
    let from = "";
    let to: string[] = [];

    const resetEnvelope = () => {
      from = "";
      to = [];
      dataLines = [];
    };

    socket.on("data", (chunk: string) => {
      buffer += chunk;
      let lineEnd = buffer.indexOf("\r\n");
      while (lineEnd >= 0) {
        const line = buffer.slice(0, lineEnd);
        buffer = buffer.slice(lineEnd + 2);

        if (inData) {
          if (line === ".") {
            messages.push({
              from,
              to: [...to],
              raw: dataLines.join("\r\n"),
            });
            inData = false;
            resetEnvelope();
            socket.write("250 2.0.0 OK\r\n");
          } else {
            dataLines.push(line.startsWith("..") ? line.slice(1) : line);
          }
        } else {
          const upper = line.toUpperCase();
          if (upper.startsWith("EHLO") || upper.startsWith("HELO")) {
            socket.write("250-fake-smtp\r\n250 SIZE 10485760\r\n");
          } else if (upper.startsWith("MAIL FROM:")) {
            from = extractAddress(line.slice(line.indexOf(":") + 1));
            socket.write("250 2.1.0 OK\r\n");
          } else if (upper.startsWith("RCPT TO:")) {
            to.push(extractAddress(line.slice(line.indexOf(":") + 1)));
            socket.write("250 2.1.5 OK\r\n");
          } else if (upper === "DATA") {
            inData = true;
            dataLines = [];
            socket.write("354 End data with <CR><LF>.<CR><LF>\r\n");
          } else if (upper === "RSET") {
            resetEnvelope();
            socket.write("250 OK\r\n");
          } else if (upper === "QUIT") {
            socket.write("221 2.0.0 Bye\r\n");
            socket.end();
          } else if (upper === "NOOP") {
            socket.write("250 OK\r\n");
          } else {
            socket.write("250 OK\r\n");
          }
        }

        lineEnd = buffer.indexOf("\r\n");
      }
    });

    socket.on("close", () => {
      sockets.delete(socket);
    });
    socket.on("error", () => {
      sockets.delete(socket);
    });
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Alamat server SMTP palsu tidak tersedia.");
  }

  return {
    host: "127.0.0.1",
    port: address.port,
    messages,
    close: async () => {
      for (const socket of sockets) {
        socket.destroy();
      }
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

function extractAddress(value: string): string {
  const match = /<([^>]+)>/.exec(value);
  return (match?.[1] ?? value).trim().toLowerCase();
}
