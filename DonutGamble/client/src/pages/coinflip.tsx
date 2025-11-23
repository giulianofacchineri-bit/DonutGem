import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Coins } from "lucide-react";
import { Link } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import type { Transaction } from "@shared/schema";

interface CoinflipResult {
  result: "heads" | "tails";
  won: boolean;
  winAmount: number;
  newBalance: string;
}

export default function Coinflip() {
  const [betAmount, setBetAmount] = useState("");
  const [choice, setChoice] = useState<"heads" | "tails">("heads");
  const [result, setResult] = useState<CoinflipResult | null>(null);
  const [isFlipping, setIsFlipping] = useState(false);
  const [pendingResult, setPendingResult] = useState<CoinflipResult | null>(null);
  const { balance, refreshBalance } = useAuth();
  const { toast } = useToast();

  const { data: recentFlips } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions/coinflip"],
  });

  const flipMutation = useMutation({
    mutationFn: async (data: { betAmount: number; choice: "heads" | "tails" }) => {
      const response = await apiRequest("POST", "/api/coinflip/play", data);
      return response.json();
    },
    onSuccess: (data: CoinflipResult) => {
      setPendingResult(data);
      setIsFlipping(true);
      setTimeout(() => {
        setResult(data);
        setIsFlipping(false);
        setPendingResult(null);
        refreshBalance();
        queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
        queryClient.invalidateQueries({ queryKey: ["/api/transactions/coinflip"] });
        
        toast({
          title: data.won ? "You won! 🎉" : "You lost",
          description: data.won 
            ? `You won $${data.winAmount.toFixed(2)}!` 
            : `Better luck next time`,
          variant: data.won ? "default" : "destructive",
        });
      }, 3000);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to play",
        variant: "destructive",
      });
    },
  });

  const handleFlip = () => {
    const amount = parseFloat(betAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Invalid bet",
        description: "Please enter a valid amount",
        variant: "destructive",
      });
      return;
    }

    if (amount > parseFloat(balance)) {
      toast({
        title: "Insufficient balance",
        description: "You don't have enough funds",
        variant: "destructive",
      });
      return;
    }

    setResult(null);
    flipMutation.mutate({ betAmount: amount, choice });
  };

  const presetAmounts = [10, 50, 100, 500];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild data-testid="button-back">
          <Link href="/">
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-4xl font-bold">Coinflip</h1>
          <p className="text-muted-foreground">50/50 chance to double your bet</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Place Your Bet</CardTitle>
            <CardDescription>Choose heads or tails and the amount to bet</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <Label>Choose Side</Label>
              <div className="grid grid-cols-2 gap-4">
                <Button
                  variant={choice === "heads" ? "default" : "outline"}
                  className="h-20 text-lg"
                  onClick={() => setChoice("heads")}
                  disabled={isFlipping || flipMutation.isPending}
                  data-testid="button-choice-heads"
                >
                  Heads
                </Button>
                <Button
                  variant={choice === "tails" ? "default" : "outline"}
                  className="h-20 text-lg"
                  onClick={() => setChoice("tails")}
                  disabled={isFlipping || flipMutation.isPending}
                  data-testid="button-choice-tails"
                >
                  Tails
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bet-amount">Bet Amount</Label>
              <Input
                id="bet-amount"
                type="number"
                placeholder="Enter amount"
                value={betAmount}
                onChange={(e) => setBetAmount(e.target.value)}
                disabled={isFlipping || flipMutation.isPending}
                data-testid="input-bet-amount"
              />
              <div className="flex gap-2 flex-wrap">
                {presetAmounts.map((amount) => (
                  <Button
                    key={amount}
                    variant="secondary"
                    size="sm"
                    onClick={() => setBetAmount(amount.toString())}
                    disabled={isFlipping || flipMutation.isPending}
                    data-testid={`button-preset-${amount}`}
                  >
                    ${amount}
                  </Button>
                ))}
              </div>
            </div>

            <Button
              className="w-full h-12 text-lg"
              onClick={handleFlip}
              disabled={isFlipping || flipMutation.isPending || !betAmount}
              data-testid="button-flip"
            >
              {isFlipping ? "Flipping..." : "Flip Coin"}
            </Button>

            {isFlipping && (
              <div className="flex justify-center py-12" style={{ perspective: "1200px" }}>
                <div 
                  className="relative w-40 h-40"
                  style={{
                    animation: `flip 0.3s infinite linear 0s, land 0.5s ease-out 2.5s forwards`,
                    transformStyle: "preserve-3d",
                    "--final-rotation": pendingResult?.result === "tails" ? "180deg" : "0deg",
                  } as React.CSSProperties}
                  data-testid="coin-flip-animation"
                >
                  {/* Heads side */}
                  <div 
                    className="absolute inset-0 w-40 h-40 rounded-full flex items-center justify-center shadow-2xl"
                    style={{
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                      transformStyle: "preserve-3d",
                    }}
                  >
                    <div className="absolute inset-0 rounded-full" style={{
                      background: "linear-gradient(135deg, #c41e3a 0%, #8b1428 25%, #c41e3a 50%, #8b1428 75%, #c41e3a 100%)",
                      boxShadow: "inset -2px -2px 5px rgba(0,0,0,0.4), inset 2px 2px 5px rgba(255,255,255,0.2), 0 10px 30px rgba(0,0,0,0.5)",
                    }} />
                    <div className="absolute inset-0 rounded-full" style={{
                      background: "repeating-linear-gradient(90deg, transparent 0px, transparent 8px, rgba(0,0,0,0.2) 8px, rgba(0,0,0,0.2) 9px)",
                    }} />
                    <div className="relative w-32 h-32 rounded-full bg-gradient-to-br from-amber-100 to-amber-200 flex items-center justify-center border-4 border-amber-300 shadow-inner">
                      <div className="text-center">
                        <div className="text-5xl font-bold text-amber-900">H</div>
                        <div className="text-lg font-bold text-amber-800 tracking-widest">HEADS</div>
                      </div>
                    </div>
                  </div>

                  {/* Tails side */}
                  <div 
                    className="absolute inset-0 w-40 h-40 rounded-full flex items-center justify-center shadow-2xl"
                    style={{
                      transform: "rotateY(180deg)",
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                      transformStyle: "preserve-3d",
                    }}
                  >
                    <div className="absolute inset-0 rounded-full" style={{
                      background: "linear-gradient(135deg, #c41e3a 0%, #8b1428 25%, #c41e3a 50%, #8b1428 75%, #c41e3a 100%)",
                      boxShadow: "inset -2px -2px 5px rgba(0,0,0,0.4), inset 2px 2px 5px rgba(255,255,255,0.2), 0 10px 30px rgba(0,0,0,0.5)",
                    }} />
                    <div className="absolute inset-0 rounded-full" style={{
                      background: "repeating-linear-gradient(90deg, transparent 0px, transparent 8px, rgba(0,0,0,0.2) 8px, rgba(0,0,0,0.2) 9px)",
                    }} />
                    <div className="relative w-32 h-32 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center border-4 border-blue-300 shadow-inner">
                      <div className="text-center">
                        <div className="text-5xl font-bold text-blue-900">T</div>
                        <div className="text-lg font-bold text-blue-800 tracking-widest">TAILS</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {result && (
              <div className={`text-center p-6 rounded-md ${
                result.won ? "bg-primary/10 border-2 border-primary" : "bg-destructive/10 border-2 border-destructive"
              }`}>
                <div className="text-3xl font-bold mb-2" data-testid="text-result">
                  {result.result.toUpperCase()}
                </div>
                <div className={`text-2xl font-bold ${result.won ? "text-primary" : "text-destructive"}`}>
                  {result.won ? `+$${result.winAmount.toFixed(2)}` : `-$${betAmount}`}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Flips</CardTitle>
            <CardDescription>Last 10 coinflip results</CardDescription>
          </CardHeader>
          <CardContent>
            {!recentFlips || recentFlips.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Coins className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No flips yet</p>
                <p className="text-sm mt-1">Your recent flips will appear here</p>
              </div>
            ) : (
              <div className="space-y-2">
                {recentFlips.slice(0, 10).map((flip) => {
                  const details = flip.details ? JSON.parse(flip.details) : {};
                  return (
                    <div
                      key={flip.id}
                      className="flex items-center justify-between p-3 rounded-md bg-muted/50"
                      data-testid={`flip-result-${flip.id}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-md flex items-center justify-center ${
                          flip.type === "win" ? "bg-primary/20" : "bg-destructive/20"
                        }`}>
                          <Coins className={`w-5 h-5 ${
                            flip.type === "win" ? "text-primary" : "text-destructive"
                          }`} />
                        </div>
                        <div>
                          <div className="font-medium capitalize">{details.result || "Unknown"}</div>
                          <div className="text-xs text-muted-foreground">
                            Bet: ${parseFloat(details.betAmount || "0").toFixed(2)}
                          </div>
                        </div>
                      </div>
                      <div className={`text-lg font-mono font-bold ${
                        flip.type === "win" ? "text-primary" : "text-destructive"
                      }`}>
                        {flip.type === "win" ? "+" : "-"}${parseFloat(flip.amount).toFixed(2)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
