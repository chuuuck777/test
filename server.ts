import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import { nanoid } from "nanoid";
import fs from "fs-extra";

// --- Types ---
interface Transaction {
  id: string;
  amount: number;
  type: 'expense' | 'income';
  category: string;
  note: string;
  createdBy: string;
  createdAt: number;
}

interface Ledger {
  id: string;
  name: string;
  members: { id: string; name: string; role: 'admin' | 'member' }[];
  transactions: Transaction[];
}

// --- Persistence Logic ---
const DB_FILE = path.join(process.cwd(), 'db.json');

async function loadLedgers(): Promise<Record<string, Ledger>> {
  try {
    if (await fs.pathExists(DB_FILE)) {
      return await fs.readJson(DB_FILE);
    }
  } catch (err) {
    console.error("Error loading DB:", err);
  }
  // Default initial state
  return {
    "default-ledger": {
      id: "default-ledger",
      name: "旅行账本",
      members: [
        { id: "user-1", name: "张三", role: "admin" },
        { id: "user-2", name: "李四", role: "member" }
      ],
      transactions: []
    }
  };
}

async function saveLedgers(data: Record<string, Ledger>) {
  try {
    await fs.writeJson(DB_FILE, data, { spaces: 2 });
  } catch (err) {
    console.error("Error saving DB:", err);
  }
}

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  const PORT = 3000;
  let ledgers = await loadLedgers();

  // --- Socket.io Logic ---
  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join-ledger", (ledgerId) => {
      socket.join(ledgerId);
      console.log(`User ${socket.id} joined ledger ${ledgerId}`);
      if (ledgers[ledgerId]) {
        socket.emit("ledger-data", ledgers[ledgerId]);
      }
    });

    socket.on("add-member", async ({ ledgerId, member }) => {
      if (ledgers[ledgerId]) {
        const exists = ledgers[ledgerId].members.find(m => m.id === member.id);
        if (!exists) {
          ledgers[ledgerId].members.push(member);
          await saveLedgers(ledgers);
          io.to(ledgerId).emit("member-added", member);
        }
      }
    });

    socket.on("add-transaction", async ({ ledgerId, transaction }) => {
      if (ledgers[ledgerId]) {
        const newTransaction = { ...transaction, id: nanoid(), createdAt: Date.now() };
        ledgers[ledgerId].transactions.push(newTransaction);
        await saveLedgers(ledgers);
        io.to(ledgerId).emit("transaction-added", newTransaction);
      }
    });

    socket.on("delete-transaction", async ({ ledgerId, transactionId }) => {
      if (ledgers[ledgerId]) {
        ledgers[ledgerId].transactions = ledgers[ledgerId].transactions.filter(t => t.id !== transactionId);
        await saveLedgers(ledgers);
        io.to(ledgerId).emit("transaction-deleted", transactionId);
      }
    });

    socket.on("update-transaction", async ({ ledgerId, transaction }) => {
      if (ledgers[ledgerId]) {
        const index = ledgers[ledgerId].transactions.findIndex(t => t.id === transaction.id);
        if (index !== -1) {
          ledgers[ledgerId].transactions[index] = { ...ledgers[ledgerId].transactions[index], ...transaction };
          await saveLedgers(ledgers);
          io.to(ledgerId).emit("transaction-updated", ledgers[ledgerId].transactions[index]);
        }
      }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
    });
  });

  // --- Vite Middleware ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
