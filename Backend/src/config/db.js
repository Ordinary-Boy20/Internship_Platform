const mongoose = require("mongoose");
const dns = require("dns");

// Some networks cannot resolve MongoDB SRV records with their default DNS.
// The original project forced public DNS servers; keep that behaviour but make it configurable.
const DEFAULT_DNS_SERVERS = ["1.1.1.1", "8.8.8.8"];

const connectDB = async () => {
    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is not set. Copy .env.example to .env and fill it in.");
    }

    const dnsServers = process.env.DNS_SERVERS
        ? process.env.DNS_SERVERS.split(",").map((s) => s.trim()).filter(Boolean)
        : DEFAULT_DNS_SERVERS;
    dns.setServers(dnsServers);

    await mongoose.connect(process.env.MONGO_URI);
    console.log("Database connected");
};

module.exports = connectDB;
