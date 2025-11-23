import { Pool } from "@neondatabase/serverless";
import {
  type User,
  type InsertUser,
  type Transaction,
  type InsertTransaction,
  type GameResult,
  type InsertGameResult,
  type InsertLotteryTicket,
  type LotteryTicket,
  type LotteryDraw,
  type InsertLotteryDraw,
  type InsertWithdrawal,
  type Withdrawal,
  type InsertChatMessage,
  type ChatMessage,
  users,
  transactions,
  gameResults,
  lotteryTickets,
  lotteryDraws,
  withdrawals,
  chatMessages,
} from "@shared/schema";
import { drizzle } from "drizzle-orm/neon-serverless";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserBalance(userId: string, newBalance: string): Promise<void>;

  // Transaction operations
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  getTransactionsByUserId(userId: string): Promise<Transaction[]>;
  getTransactionsByGame(userId: string, game: string): Promise<Transaction[]>;

  // Game result operations
  createGameResult(result: InsertGameResult): Promise<GameResult>;

  // Lottery operations
  createLotteryTicket(ticket: InsertLotteryTicket): Promise<LotteryTicket>;
  getUserLotteryTickets(userId: string, drawDate: Date): Promise<LotteryTicket[]>;
  getTodayLotteryDraw(): Promise<LotteryDraw | undefined>;
  createLotteryDraw(draw: InsertLotteryDraw): Promise<LotteryDraw>;

  // Withdrawal operations
  createWithdrawal(withdrawal: InsertWithdrawal): Promise<Withdrawal>;
  getUserWithdrawals(userId: string): Promise<Withdrawal[]>;
  getWithdrawal(id: string): Promise<Withdrawal | undefined>;
  getAllPendingWithdrawals(): Promise<Array<Withdrawal & { user: User }>>;
  updateWithdrawalStatus(id: string, status: "pending" | "completed" | "cancelled"): Promise<Withdrawal>;

  // Chat operations
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  getRecentChatMessages(limit?: number): Promise<ChatMessage[]>;
}

export class DbStorage implements IStorage {
  private db: ReturnType<typeof drizzle>;

  constructor() {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    this.db = drizzle(pool);
  }

  async getUser(id: string): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await this.db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await this.db.insert(users).values(insertUser).returning();
    return result[0];
  }

  async updateUserBalance(userId: string, newBalance: string): Promise<void> {
    await this.db.update(users).set({ balance: newBalance }).where(eq(users.id, userId));
  }

  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const result = await this.db.insert(transactions).values(transaction).returning();
    return result[0];
  }

  async getTransactionsByUserId(userId: string): Promise<Transaction[]> {
    return await this.db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.createdAt));
  }

  async getTransactionsByGame(userId: string, game: string): Promise<Transaction[]> {
    return await this.db
      .select()
      .from(transactions)
      .where(and(
        eq(transactions.userId, userId),
        eq(transactions.game, game)
      ))
      .orderBy(desc(transactions.createdAt));
  }

  async createGameResult(result: InsertGameResult): Promise<GameResult> {
    const dbResult = await this.db.insert(gameResults).values(result).returning();
    return dbResult[0];
  }

  async createLotteryTicket(ticket: InsertLotteryTicket): Promise<LotteryTicket> {
    const result = await this.db.insert(lotteryTickets).values(ticket).returning();
    return result[0];
  }

  async getUserLotteryTickets(userId: string, drawDate: Date): Promise<LotteryTicket[]> {
    return await this.db
      .select()
      .from(lotteryTickets)
      .where(and(
        eq(lotteryTickets.userId, userId),
        eq(lotteryTickets.drawDate, drawDate)
      ))
      .orderBy(desc(lotteryTickets.createdAt));
  }

  async getTodayLotteryDraw(): Promise<LotteryDraw | undefined> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const result = await this.db
      .select()
      .from(lotteryDraws)
      .where(and(
        eq(lotteryDraws.drawDate, today),
      ))
      .limit(1);
    return result[0];
  }

  async createLotteryDraw(draw: InsertLotteryDraw): Promise<LotteryDraw> {
    const result = await this.db.insert(lotteryDraws).values(draw).returning();
    return result[0];
  }

  async createWithdrawal(withdrawal: InsertWithdrawal): Promise<Withdrawal> {
    const result = await this.db.insert(withdrawals).values(withdrawal).returning();
    return result[0];
  }

  async getUserWithdrawals(userId: string): Promise<Withdrawal[]> {
    return await this.db
      .select()
      .from(withdrawals)
      .where(eq(withdrawals.userId, userId))
      .orderBy(desc(withdrawals.createdAt));
  }

  async getWithdrawal(id: string): Promise<Withdrawal | undefined> {
    const result = await this.db
      .select()
      .from(withdrawals)
      .where(eq(withdrawals.id, id))
      .limit(1);
    return result[0];
  }

  async getAllPendingWithdrawals(): Promise<Array<Withdrawal & { user: User }>> {
    const result = await this.db
      .select({
        withdrawal: withdrawals,
        user: users,
      })
      .from(withdrawals)
      .innerJoin(users, eq(withdrawals.userId, users.id))
      .where(eq(withdrawals.status, "pending"))
      .orderBy(withdrawals.createdAt);
    
    return result.map(row => ({
      ...row.withdrawal,
      user: row.user,
    }));
  }

  async updateWithdrawalStatus(id: string, status: "pending" | "completed" | "cancelled"): Promise<Withdrawal> {
    const result = await this.db
      .update(withdrawals)
      .set({ status, completedAt: status === "completed" ? new Date() : null })
      .where(eq(withdrawals.id, id))
      .returning();
    return result[0];
  }

  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const result = await this.db.insert(chatMessages).values(message).returning();
    return result[0];
  }

  async getRecentChatMessages(limit: number = 50): Promise<ChatMessage[]> {
    return await this.db
      .select()
      .from(chatMessages)
      .orderBy(desc(chatMessages.createdAt))
      .limit(limit);
  }
}

export const storage = new DbStorage();
