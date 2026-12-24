// Proxy ภายในเครื่อง: ให้ Chromium ออกเน็ตได้เฉพาะที่อยู่สาธารณะ (กัน SSRF รวมถึง redirect)
const http = require("http");
const net = require("net");
const dns = require("dns").promises;

const blocked = new net.BlockList();
[["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
 ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]]
  .forEach(([ip, bits]) => blocked.addSubnet(ip, bits, "ipv4"));
const globalV6 = new net.BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");

async function publicAddress(host) {
  const list = await dns.lookup(host.replace(/^\[|\]$/g, ""), { all: true });
  const ok = list.every(({ address, family }) =>
    family === 4 ? !blocked.check(address, "ipv4") : globalV6.check(address, "ipv6"));
  if (!ok || !list.length) throw new Error("blocked address");
  return (list.find(a => a.family === 4) || list[0]).address;
}

function startProxy() {
  const server = http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url);
      const ip = await publicAddress(u.hostname);
      const up = http.request({ host: ip, port: u.port || 80, method: req.method,
        path: u.pathname + u.search, headers: req.headers }, r => {
        res.writeHead(r.statusCode, r.headers);
        r.pipe(res);
      });
      up.on("error", () => res.destroy());
      req.pipe(up);
    } catch {
      res.writeHead(403).end("Blocked");
    }
  });

  server.on("connect", async (req, client, head) => {
    client.on("error", () => {});
    try {
      const u = new URL(`http://${req.url}`);
      const ip = await publicAddress(u.hostname);
      const up = net.connect(Number(u.port || 80), ip, () => {
        client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
        up.write(head);
        up.pipe(client);
        client.pipe(up);
      });
      up.on("error", () => client.destroy());
      client.on("close", () => up.destroy());
    } catch {
      client.end("HTTP/1.1 403 Forbidden\r\n\r\n");
    }
  });

  return new Promise(resolve => server.listen(0, "127.0.0.1",
    () => resolve(`http://127.0.0.1:${server.address().port}`)));
}

module.exports = { startProxy };
