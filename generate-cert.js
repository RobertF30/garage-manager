const selfsigned = require("selfsigned");
const fs = require("fs");

const attrs = [{ name: "commonName", value: "localhost" }];

const pems = selfsigned.generate(attrs, {
    days: 365,
    keySize: 2048,
    algorithm: "sha256"
});

if (!pems || !pems.private || !pems.cert) {
    throw new Error("Certificate generation failed");
}

fs.writeFileSync("key.pem", pems.private);
fs.writeFileSync("cert.pem", pems.cert);

console.log("Certificates generated successfully!");