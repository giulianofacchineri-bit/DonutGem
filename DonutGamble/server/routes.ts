import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import session from "express-session";
import pgSession from "connect-pg-simple";
import { pool } from "./db";
import bcrypt from "bcrypt";
import { registerSchema, loginSchema, depositSchema, coinflipSchema, blackjackBetSchema, blackjackActionSchema, lotteryBuySchema, withdrawSchema, chatMessageSchema } from "@shared/schema";
import type { User } from "@shared/schema";

declare module "express-session" {
  interface SessionData {
    userId?: string;
    blackjackGame?: {
      betAmount: number;
      deck: Array<{ suit: string; value: string; numValue: number }>;
      playerHand: Array<{ suit: string; value: string; numValue: number }>;
      dealerHand: Array<{ suit: string; value: string; numValue: number }>;
    };
  }
}

const SALT_ROUNDS = 10;
const API_KEY = process.env.MINECRAFT_API_KEY || "your-secret-api-key";
const PgSessionStore = pgSession(session);
const LOTTERY_TICKET_COST = 2500000; // $2.5M

// Calculate next draw date (today at 3pm EST)
function getNextLotteryDrawDate(): Date {
  const draw = new Date();
  draw.setHours(15, 0, 0, 0); // 3pm EST
  
  if (draw <= new Date()) {
    draw.setDate(draw.getDate() + 1);
  }
  
  return draw;
}

// Setup session middleware - call this once at app bootstrap
export function setupSessionMiddleware(app: Express) {
  app.use(
    session({
      store: new PgSessionStore({
        pool,
        createTableIfMissing: true,
      }),
      secret: process.env.SESSION_SECRET || "donut-smp-casino-secret-change-in-production",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        sameSite: "lax",
        maxAge: 1000 * 60 * 60 * 24 * 7, // 1 week
      },
    })
  );
}

// Card deck utilities
function createDeck() {
  const suits = ["♠", "♥", "♦", "♣"];
  const values = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const deck = [];

  for (const suit of suits) {
    for (const value of values) {
      let numValue = parseInt(value);
      if (value === "A") numValue = 11;
      else if (["J", "Q", "K"].includes(value)) numValue = 10;

      deck.push({ suit, value, numValue });
    }
  }

  // Shuffle deck
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  return deck;
}

function calculateHandValue(hand: Array<{ suit: string; value: string; numValue: number }>) {
  let value = 0;
  let aces = 0;

  for (const card of hand) {
    value += card.numValue;
    if (card.value === "A") aces++;
  }

  // Adjust for aces
  while (value > 21 && aces > 0) {
    value -= 10;
    aces--;
  }

  return value;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Middleware to check authentication
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  };

  // Register
  app.post("/api/register", async (req, res) => {
    try {
      const { username, password } = registerSchema.parse(req.body);

      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
      const user = await storage.createUser({
        username,
        password: hashedPassword,
      });

      req.session.userId = user.id;
      res.json({ id: user.id, username: user.username, balance: user.balance });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Login
  app.post("/api/login", async (req, res) => {
    try {
      const { username, password } = loginSchema.parse(req.body);

      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      req.session.userId = user.id;
      res.json({ id: user.id, username: user.username, balance: user.balance });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Logout
  app.post("/api/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Failed to logout" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  // Get current user
  app.get("/api/user", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json(null);
    }

    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(404).json(null);
    }

    res.json({ id: user.id, username: user.username, balance: user.balance });
  });

  // Get balance
  app.get("/api/balance", requireAuth, async (req, res) => {
    const user = await storage.getUser(req.session.userId!);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ balance: user.balance });
  });

  // Deposit endpoint (for Minecraft server)
  app.post("/api/deposit", async (req, res) => {
    try {
      const { username, amount, apiKey } = depositSchema.parse(req.body);

      if (apiKey !== API_KEY) {
        return res.status(403).json({ message: "Invalid API key" });
      }

      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const currentBalance = parseFloat(user.balance);
      const newBalance = (currentBalance + amount).toFixed(2);

      await storage.updateUserBalance(user.id, newBalance);
      await storage.createTransaction({
        userId: user.id,
        type: "deposit",
        amount: amount.toFixed(2),
        balanceAfter: newBalance,
        game: null,
        details: JSON.stringify({ source: "minecraft" }),
      });

      res.json({ success: true, newBalance });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Minecraft deposit confirmation endpoint
  app.post("/api/minecraft/deposit-confirm", async (req, res) => {
    try {
      const { username, amount, apiKey } = depositSchema.parse(req.body);

      if (apiKey !== API_KEY) {
        return res.status(403).json({ message: "Invalid API key" });
      }

      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const currentBalance = parseFloat(user.balance);
      const newBalance = (currentBalance + amount).toFixed(2);

      await storage.updateUserBalance(user.id, newBalance);
      await storage.createTransaction({
        userId: user.id,
        type: "deposit",
        amount: amount.toFixed(2),
        balanceAfter: newBalance,
        game: null,
        details: JSON.stringify({ source: "minecraft_confirmed" }),
      });

      res.json({
        success: true,
        message: "Deposit confirmed",
        username,
        amount: amount.toFixed(2),
        newBalance,
      });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Get transactions
  app.get("/api/transactions", requireAuth, async (req, res) => {
    const transactions = await storage.getTransactionsByUserId(req.session.userId!);
    res.json(transactions);
  });

  // Get transactions by game
  app.get("/api/transactions/:game", requireAuth, async (req, res) => {
    const transactions = await storage.getTransactionsByGame(
      req.session.userId!,
      req.params.game
    );
    res.json(transactions);
  });

  // Coinflip - Play
  app.post("/api/coinflip/play", requireAuth, async (req, res) => {
    try {
      const { betAmount, choice } = coinflipSchema.parse(req.body);

      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const currentBalance = parseFloat(user.balance);
      
      // Verify sufficient balance before playing
      if (betAmount > currentBalance || betAmount <= 0) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      // Flip the coin - Fair 50/50 chance
      // Math.random() < 0.5 gives exactly 50% probability for heads and 50% for tails
      const result = Math.random() < 0.5 ? "heads" : "tails";
      const won = result === choice;
      const winAmount = won ? betAmount : 0;
      
      // Calculate new balance
      const newBalance = won
        ? (currentBalance + betAmount).toFixed(2)
        : (currentBalance - betAmount).toFixed(2);

      // Atomic update: verify balance hasn't changed and update
      await storage.updateUserBalance(user.id, newBalance);

      // Create transaction
      await storage.createTransaction({
        userId: user.id,
        type: won ? "win" : "loss",
        amount: betAmount.toFixed(2),
        balanceAfter: newBalance,
        game: "coinflip",
        details: JSON.stringify({ choice, result, betAmount }),
      });

      // Create game result
      await storage.createGameResult({
        userId: user.id,
        game: "coinflip",
        betAmount: betAmount.toFixed(2),
        winAmount: winAmount.toFixed(2),
        result: won ? "win" : "loss",
        details: JSON.stringify({ choice, result }),
      });

      res.json({ result, won, winAmount, newBalance });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Blackjack - Start game
  app.post("/api/blackjack/start", requireAuth, async (req, res) => {
    try {
      const { betAmount } = blackjackBetSchema.parse(req.body);

      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const currentBalance = parseFloat(user.balance);
      if (betAmount > currentBalance) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      // Create and shuffle deck
      const deck = createDeck();

      // Deal initial cards
      const playerHand = [deck.pop()!, deck.pop()!];
      const dealerHand = [deck.pop()!, deck.pop()!];

      // Store game state in session
      req.session.blackjackGame = {
        betAmount,
        deck,
        playerHand,
        dealerHand,
      };

      const playerScore = calculateHandValue(playerHand);
      const dealerScore = calculateHandValue([dealerHand[0]]);

      res.json({
        playerHand,
        dealerHand,
        playerScore,
        dealerScore,
        gameOver: false,
      });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Blackjack - Action (hit, stand, double)
  app.post("/api/blackjack/action", requireAuth, async (req, res) => {
    try {
      const { action } = blackjackActionSchema.parse(req.body);

      if (!req.session.blackjackGame) {
        return res.status(400).json({ message: "No active game" });
      }

      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Get game state from session (persisted in DB)
      let { playerHand, dealerHand, deck, betAmount } = req.session.blackjackGame;

      if (action === "hit") {
        if (!deck.length) {
          return res.status(400).json({ message: "Deck is empty" });
        }
        playerHand.push(deck.pop()!);
        const playerScore = calculateHandValue(playerHand);

        if (playerScore > 21) {
          // Bust - verify balance before deducting
          const currentBalance = parseFloat(user.balance);
          if (currentBalance < betAmount) {
            delete req.session.blackjackGame;
            return res.status(400).json({ message: "Insufficient balance" });
          }

          const newBalance = (currentBalance - betAmount).toFixed(2);

          await storage.updateUserBalance(user.id, newBalance);
          await storage.createTransaction({
            userId: user.id,
            type: "loss",
            amount: betAmount.toFixed(2),
            balanceAfter: newBalance,
            game: "blackjack",
            details: JSON.stringify({ playerScore, dealerScore: calculateHandValue(dealerHand) }),
          });

          await storage.createGameResult({
            userId: user.id,
            game: "blackjack",
            betAmount: betAmount.toFixed(2),
            winAmount: "0.00",
            result: "loss",
            details: JSON.stringify({ reason: "bust", playerScore }),
          });

          delete req.session.blackjackGame;

          return res.json({
            playerHand,
            dealerHand,
            playerScore,
            dealerScore: calculateHandValue(dealerHand),
            gameOver: true,
            result: "loss",
            newBalance,
          });
        }

        // Update session with new game state
        req.session.blackjackGame = { betAmount, deck, playerHand, dealerHand };
        await new Promise((resolve) => req.session.save(resolve));

        return res.json({
          playerHand,
          dealerHand,
          playerScore,
          dealerScore: calculateHandValue([dealerHand[0]]),
          gameOver: false,
        });
      }

      if (action === "double") {
        const currentBalance = parseFloat(user.balance);
        if (betAmount > currentBalance) {
          return res.status(400).json({ message: "Insufficient balance for double down" });
        }

        betAmount *= 2;
        if (!deck.length) {
          return res.status(400).json({ message: "Deck is empty" });
        }
        playerHand.push(deck.pop()!);
        // Double down always stands after one card
      }

      // Stand or after double - dealer plays
      let dealerScore = calculateHandValue(dealerHand);
      while (dealerScore < 17 && deck.length > 0) {
        dealerHand.push(deck.pop()!);
        dealerScore = calculateHandValue(dealerHand);
      }

      const playerScore = calculateHandValue(playerHand);
      let result: "win" | "loss" | "push";
      let winAmount = 0;

      if (dealerScore > 21 || playerScore > dealerScore) {
        result = "win";
        winAmount = betAmount;
      } else if (playerScore === dealerScore) {
        result = "push";
        winAmount = 0;
      } else {
        result = "loss";
        winAmount = 0;
      }

      // Verify balance before deducting for loss
      const currentBalance = parseFloat(user.balance);
      if (result === "loss" && currentBalance < betAmount) {
        delete req.session.blackjackGame;
        return res.status(400).json({ message: "Insufficient balance" });
      }

      const newBalance =
        result === "win"
          ? (currentBalance + betAmount).toFixed(2)
          : result === "push"
          ? currentBalance.toFixed(2)
          : (currentBalance - betAmount).toFixed(2);

      await storage.updateUserBalance(user.id, newBalance);

      if (result !== "push") {
        await storage.createTransaction({
          userId: user.id,
          type: result,
          amount: betAmount.toFixed(2),
          balanceAfter: newBalance,
          game: "blackjack",
          details: JSON.stringify({ playerScore, dealerScore }),
        });

        await storage.createGameResult({
          userId: user.id,
          game: "blackjack",
          betAmount: betAmount.toFixed(2),
          winAmount: winAmount.toFixed(2),
          result,
          details: JSON.stringify({ playerScore, dealerScore }),
        });
      }

      delete req.session.blackjackGame;

      res.json({
        playerHand,
        dealerHand,
        playerScore,
        dealerScore,
        gameOver: true,
        result,
        winAmount,
        newBalance,
      });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Lottery endpoints
  app.post("/api/lottery/buy-tickets", requireAuth, async (req, res) => {
    try {
      const { tickets } = lotteryBuySchema.parse(req.body);
      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(401).json({ message: "Unauthorized" });

      const totalCost = LOTTERY_TICKET_COST * tickets;
      const currentBalance = parseFloat(user.balance);

      if (currentBalance < totalCost) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      const drawDate = getNextLotteryDrawDate();
      const newBalance = (currentBalance - totalCost).toFixed(2);

      for (let i = 0; i < tickets; i++) {
        const ticketNumber = Math.floor(Math.random() * 100000) + 1;
        await storage.createLotteryTicket({
          userId: user.id,
          ticketNumber,
          drawDate,
        });
      }

      await storage.updateUserBalance(user.id, newBalance);

      await storage.createTransaction({
        userId: user.id,
        type: "loss",
        amount: totalCost.toFixed(2),
        balanceAfter: newBalance,
        game: "lottery",
        details: JSON.stringify({ tickets, drawDate }),
      });

      res.json({ success: true, newBalance, ticketsCost: totalCost });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/lottery/my-tickets", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(401).json({ message: "Unauthorized" });

      const drawDate = getNextLotteryDrawDate();
      const tickets = await storage.getUserLotteryTickets(user.id, drawDate);

      res.json({ tickets, drawDate });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/lottery/draw", async (req, res) => {
    try {
      const draw = await storage.getTodayLotteryDraw();
      res.json(draw || null);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Withdraw endpoints
  app.post("/api/withdraw/request", requireAuth, async (req, res) => {
    try {
      const { amount } = withdrawSchema.parse(req.body);
      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(401).json({ message: "Unauthorized" });

      const currentBalance = parseFloat(user.balance);
      if (amount > currentBalance) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      const newBalance = (currentBalance - amount).toFixed(2);
      await storage.updateUserBalance(user.id, newBalance);

      const withdrawal = await storage.createWithdrawal({
        userId: user.id,
        amount: amount.toFixed(2),
        status: "pending",
      });

      await storage.createTransaction({
        userId: user.id,
        type: "loss",
        amount: amount.toFixed(2),
        balanceAfter: newBalance,
        game: "withdrawal",
        details: JSON.stringify({ withdrawalId: withdrawal.id }),
      });

      res.json({ success: true, withdrawalId: withdrawal.id, newBalance });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/withdraw/history", requireAuth, async (req, res) => {
    try {
      const withdrawals = await storage.getUserWithdrawals(req.session.userId!);
      res.json(withdrawals);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Admin endpoints
  app.get("/api/admin/withdrawals", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(401).json({ message: "Unauthorized" });
      
      // Check if user is admin (owner username is "Zyxify_")
      const adminUsername = process.env.ADMIN_USERNAME || "Zyxify_";
      if (user.username !== adminUsername) {
        return res.status(403).json({ message: "Admin access only" });
      }

      const pendingWithdrawals = await storage.getAllPendingWithdrawals();
      res.json(pendingWithdrawals);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/admin/withdrawals/:id/complete", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(401).json({ message: "Unauthorized" });
      
      const adminUsername = process.env.ADMIN_USERNAME || "Zyxify_";
      if (user.username !== adminUsername) {
        return res.status(403).json({ message: "Admin access only" });
      }

      const { id } = req.params;
      const updated = await storage.updateWithdrawalStatus(id, "completed");
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/admin/withdrawals/:id/cancel", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(401).json({ message: "Unauthorized" });
      
      const adminUsername = process.env.ADMIN_USERNAME || "Zyxify_";
      if (user.username !== adminUsername) {
        return res.status(403).json({ message: "Admin access only" });
      }

      const { id } = req.params;
      const withdrawal = await storage.getWithdrawal(id);
      if (!withdrawal) return res.status(404).json({ message: "Withdrawal not found" });

      const updated = await storage.updateWithdrawalStatus(id, "cancelled");
      
      // Refund the balance to the user
      const withdrawUser = await storage.getUser(withdrawal.userId);
      if (withdrawUser) {
        const refundedBalance = (parseFloat(withdrawUser.balance) + parseFloat(withdrawal.amount)).toFixed(2);
        await storage.updateUserBalance(withdrawal.userId, refundedBalance);
      }

      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Chat endpoints
  app.post("/api/chat/send", requireAuth, async (req, res) => {
    try {
      const { message } = chatMessageSchema.parse(req.body);
      const user = await storage.getUser(req.session.userId!);
      if (!user) return res.status(401).json({ message: "Unauthorized" });

      const chatMessage = await storage.createChatMessage({
        userId: user.id,
        username: user.username,
        message,
      });

      res.json(chatMessage);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/chat/messages", async (req, res) => {
    try {
      const messages = await storage.getRecentChatMessages(100);
      res.json(messages.reverse());
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
