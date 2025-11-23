import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Coins, Spade, TrendingUp, TrendingDown } from "lucide-react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Transaction } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: transactions, isLoading } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
  });

  const recentTransactions = transactions?.slice(0, 5) || [];
  const stats = {
    totalWins: transactions?.filter((t) => t.type === "win").length || 0,
    totalLosses: transactions?.filter((t) => t.type === "loss").length || 0,
    totalDeposits: transactions?.filter((t) => t.type === "deposit").length || 0,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold mb-2">Casino Dashboard</h1>
        <p className="text-muted-foreground">Choose your game and test your luck</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="hover-elevate active-elevate-2 transition-all cursor-pointer" data-testid="card-coinflip">
          <Link href="/coinflip">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
              <div className="flex-1">
                <CardTitle className="text-2xl">Coinflip</CardTitle>
                <CardDescription className="mt-2">
                  50/50 chance to double your bet
                </CardDescription>
              </div>
              <div className="flex items-center justify-center w-16 h-16 rounded-md bg-primary/10">
                <Coins className="w-10 h-10 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <Button className="w-full mt-4" data-testid="button-play-coinflip">
                Play Coinflip
              </Button>
              <p className="text-xs text-muted-foreground mt-4">
                Choose heads or tails and win 2x your bet
              </p>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover-elevate active-elevate-2 transition-all cursor-pointer" data-testid="card-blackjack">
          <Link href="/blackjack">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 gap-2">
              <div className="flex-1">
                <CardTitle className="text-2xl">Blackjack</CardTitle>
                <CardDescription className="mt-2">
                  Beat the dealer to 21
                </CardDescription>
              </div>
              <div className="flex items-center justify-center w-16 h-16 rounded-md bg-accent/10">
                <Spade className="w-10 h-10 text-accent" />
              </div>
            </CardHeader>
            <CardContent>
              <Button className="w-full mt-4" variant="secondary" data-testid="button-play-blackjack">
                Play Blackjack
              </Button>
              <p className="text-xs text-muted-foreground mt-4">
                Classic 21 game with dealer
              </p>
            </CardContent>
          </Link>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Stats</CardTitle>
          <CardDescription>Overview of your gaming activity</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <TrendingUp className="w-4 h-4" />
                Total Wins
              </div>
              <div className="text-3xl font-bold text-primary" data-testid="text-total-wins">
                {stats.totalWins}
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <TrendingDown className="w-4 h-4" />
                Total Losses
              </div>
              <div className="text-3xl font-bold text-destructive" data-testid="text-total-losses">
                {stats.totalLosses}
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <Coins className="w-4 h-4" />
                Deposits
              </div>
              <div className="text-3xl font-bold" data-testid="text-total-deposits">
                {stats.totalDeposits}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Your latest transactions</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : recentTransactions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No transactions yet</p>
              <p className="text-sm mt-2">Start playing to see your activity here</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentTransactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between p-4 rounded-md bg-muted/50"
                  data-testid={`transaction-${transaction.id}`}
                >
                  <div className="flex-1">
                    <div className="font-medium capitalize">{transaction.type}</div>
                    <div className="text-xs text-muted-foreground">
                      {transaction.game || "Deposit"}
                    </div>
                  </div>
                  <div className={`text-lg font-mono font-bold ${
                    transaction.type === "win" ? "text-primary" :
                    transaction.type === "loss" ? "text-destructive" :
                    "text-foreground"
                  }`}>
                    {transaction.type === "loss" ? "-" : "+"}${parseFloat(transaction.amount).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          )}
          {recentTransactions.length > 0 && (
            <Button variant="outline" className="w-full mt-4" asChild>
              <Link href="/history">View All Transactions</Link>
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
