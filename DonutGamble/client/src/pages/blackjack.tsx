import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";

interface Card {
  suit: string;
  value: string;
  numValue: number;
}

interface BlackjackGameState {
  playerHand: Card[];
  dealerHand: Card[];
  playerScore: number;
  dealerScore: number;
  gameOver: boolean;
  result?: "win" | "loss" | "push";
  winAmount?: number;
  newBalance?: string;
}

export default function Blackjack() {
  const [betAmount, setBetAmount] = useState("");
  const [gameState, setGameState] = useState<BlackjackGameState | null>(null);
  const { balance, refreshBalance } = useAuth();
  const { toast } = useToast();

  const startGameMutation = useMutation({
    mutationFn: async (data: { betAmount: number }) => {
      const response = await apiRequest("POST", "/api/blackjack/start", data);
      return response.json();
    },
    onSuccess: (data: BlackjackGameState) => {
      setGameState(data);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to start game",
        variant: "destructive",
      });
    },
  });

  const actionMutation = useMutation({
    mutationFn: async (action: "hit" | "stand" | "double") => {
      const response = await apiRequest("POST", "/api/blackjack/action", { action });
      return response.json();
    },
    onSuccess: (data: BlackjackGameState) => {
      setGameState(data);
      if (data.gameOver) {
        refreshBalance();
        queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
        
        const resultText = data.result === "win" ? "You won! 🎉" : 
                          data.result === "push" ? "Push" : "You lost";
        toast({
          title: resultText,
          description: data.result === "win" 
            ? `You won $${data.winAmount?.toFixed(2)}!`
            : data.result === "push"
            ? "It's a tie!"
            : "Better luck next time",
          variant: data.result === "win" ? "default" : data.result === "push" ? "default" : "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to perform action",
        variant: "destructive",
      });
    },
  });

  const handleStartGame = () => {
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

    startGameMutation.mutate({ betAmount: amount });
  };

  const handleAction = (action: "hit" | "stand" | "double") => {
    actionMutation.mutate(action);
  };

  const handleNewGame = () => {
    setGameState(null);
    setBetAmount("");
  };

  const presetAmounts = [10, 50, 100, 500];

  const renderCard = (card: Card, hidden: boolean = false) => (
    <div className="inline-block w-16 h-24 bg-card border-2 border-card-border rounded-md shadow-md flex items-center justify-center">
      {hidden ? (
        <div className="text-2xl">🂠</div>
      ) : (
        <div className="text-center">
          <div className="text-xl font-bold">{card.value}</div>
          <div className="text-sm">{card.suit}</div>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild data-testid="button-back">
          <Link href="/">
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-4xl font-bold">Blackjack</h1>
          <p className="text-muted-foreground">Beat the dealer to 21</p>
        </div>
      </div>

      {!gameState ? (
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle>Start New Game</CardTitle>
            <CardDescription>Place your bet to begin</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="bet-amount">Bet Amount</Label>
              <Input
                id="bet-amount"
                type="number"
                placeholder="Enter amount"
                value={betAmount}
                onChange={(e) => setBetAmount(e.target.value)}
                data-testid="input-bet-amount"
              />
              <div className="flex gap-2 flex-wrap">
                {presetAmounts.map((amount) => (
                  <Button
                    key={amount}
                    variant="secondary"
                    size="sm"
                    onClick={() => setBetAmount(amount.toString())}
                    data-testid={`button-preset-${amount}`}
                  >
                    ${amount}
                  </Button>
                ))}
              </div>
            </div>

            <Button
              className="w-full h-12 text-lg"
              onClick={handleStartGame}
              disabled={startGameMutation.isPending || !betAmount}
              data-testid="button-deal"
            >
              {startGameMutation.isPending ? "Dealing..." : "Deal Cards"}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6 max-w-4xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Dealer's Hand ({gameState.dealerScore})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2" data-testid="dealer-hand">
                {gameState.dealerHand.map((card, index) => (
                  <div key={index}>
                    {renderCard(card, !gameState.gameOver && index === 1)}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Your Hand ({gameState.playerScore})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 mb-6" data-testid="player-hand">
                {gameState.playerHand.map((card, index) => (
                  <div key={index}>{renderCard(card)}</div>
                ))}
              </div>

              {!gameState.gameOver ? (
                <div className="flex gap-3 flex-wrap">
                  <Button
                    onClick={() => handleAction("hit")}
                    disabled={actionMutation.isPending}
                    data-testid="button-hit"
                  >
                    Hit
                  </Button>
                  <Button
                    onClick={() => handleAction("stand")}
                    disabled={actionMutation.isPending}
                    data-testid="button-stand"
                  >
                    Stand
                  </Button>
                  <Button
                    onClick={() => handleAction("double")}
                    disabled={actionMutation.isPending || gameState.playerHand.length > 2}
                    data-testid="button-double"
                  >
                    Double Down
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className={`text-center p-6 rounded-md ${
                    gameState.result === "win" ? "bg-primary/10 border-2 border-primary" :
                    gameState.result === "push" ? "bg-muted border-2 border-border" :
                    "bg-destructive/10 border-2 border-destructive"
                  }`}>
                    <div className="text-3xl font-bold mb-2" data-testid="text-result">
                      {gameState.result === "win" ? "YOU WIN!" :
                       gameState.result === "push" ? "PUSH" : "DEALER WINS"}
                    </div>
                    {gameState.result !== "push" && (
                      <div className={`text-2xl font-bold ${
                        gameState.result === "win" ? "text-primary" : "text-destructive"
                      }`}>
                        {gameState.result === "win" 
                          ? `+$${gameState.winAmount?.toFixed(2)}` 
                          : `-$${betAmount}`}
                      </div>
                    )}
                  </div>
                  <Button
                    className="w-full"
                    onClick={handleNewGame}
                    data-testid="button-new-game"
                  >
                    New Game
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
