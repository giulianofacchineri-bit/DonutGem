import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Link } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import type { Withdrawal } from "@shared/schema";

export default function Withdraw() {
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const { balance, refreshBalance } = useAuth();
  const { toast } = useToast();

  const { data: withdrawalHistory } = useQuery<Withdrawal[]>({
    queryKey: ["/api/withdraw/history"],
  });

  const withdrawMutation = useMutation({
    mutationFn: async (data: { amount: number }) => {
      const response = await apiRequest("POST", "/api/withdraw/request", data);
      return response.json();
    },
    onSuccess: () => {
      refreshBalance();
      queryClient.invalidateQueries({ queryKey: ["/api/withdraw/history"] });
      setWithdrawAmount("");
      
      toast({
        title: "Withdrawal Requested",
        description: "Your withdrawal request has been submitted. You will be paid out shortly.",
        variant: "default",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to request withdrawal",
        variant: "destructive",
      });
    },
  });

  const handleWithdraw = () => {
    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Invalid amount",
        description: "Please enter a valid withdrawal amount",
        variant: "destructive",
      });
      return;
    }

    if (amount > parseFloat(balance || "0")) {
      toast({
        title: "Insufficient balance",
        description: `You need $${amount.toLocaleString()} but only have $${parseFloat(balance || "0").toLocaleString()}`,
        variant: "destructive",
      });
      return;
    }

    withdrawMutation.mutate({ amount });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-500/10 border-green-500/30 text-green-600";
      case "pending":
        return "bg-yellow-500/10 border-yellow-500/30 text-yellow-600";
      case "cancelled":
        return "bg-red-500/10 border-red-500/30 text-red-600";
      default:
        return "bg-muted border-border text-muted-foreground";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild data-testid="button-back">
          <Link href="/">
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-4xl font-bold">Withdraw Funds</h1>
          <p className="text-muted-foreground">Request a manual payout</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Request Withdrawal</CardTitle>
            <CardDescription>Withdraw your balance from the casino</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="withdraw-amount">Withdrawal Amount ($)</Label>
              <Input
                id="withdraw-amount"
                type="number"
                placeholder="Enter amount"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                min="0"
                step="0.01"
                data-testid="input-withdraw-amount"
              />
              <div className="text-sm text-muted-foreground">
                Available balance: ${parseFloat(balance || "0").toLocaleString()}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setWithdrawAmount(Math.floor(parseFloat(balance || "0") / 4).toString())}
                data-testid="button-quarter"
              >
                25%
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setWithdrawAmount(Math.floor(parseFloat(balance || "0") / 2).toString())}
                data-testid="button-half"
              >
                50%
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setWithdrawAmount(Math.floor(parseFloat(balance || "0") * 0.75).toString())}
                data-testid="button-threequarters"
              >
                75%
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setWithdrawAmount(balance || "0")}
                data-testid="button-all"
              >
                All
              </Button>
            </div>

            <Button
              className="w-full h-12 text-lg"
              onClick={handleWithdraw}
              disabled={withdrawMutation.isPending || !withdrawAmount}
              data-testid="button-withdraw"
            >
              {withdrawMutation.isPending ? "Processing..." : "Request Withdrawal"}
            </Button>

            <div className="bg-primary/10 border border-primary/20 rounded-md p-3 text-sm">
              <p className="font-semibold mb-2">How it works:</p>
              <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                <li>Request your withdrawal amount</li>
                <li>Funds will be deducted from your balance immediately</li>
                <li>Owner will pay you out manually</li>
                <li>Status will update when payment is complete</li>
              </ol>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ArrowUpRight className="w-5 h-5" />
              Withdrawal History
            </CardTitle>
            <CardDescription>Your recent withdrawal requests</CardDescription>
          </CardHeader>
          <CardContent>
            {!withdrawalHistory || withdrawalHistory.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>No withdrawal requests yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {withdrawalHistory.map((withdrawal) => (
                  <div
                    key={withdrawal.id}
                    className="flex items-center justify-between p-3 rounded-md bg-muted/50 border"
                    data-testid={`withdrawal-${withdrawal.id}`}
                  >
                    <div className="flex-1">
                      <div className="font-mono font-bold text-primary">
                        ${parseFloat(withdrawal.amount).toLocaleString()}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(withdrawal.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div
                      className={`px-3 py-1 rounded-full text-xs font-semibold border capitalize ${getStatusColor(
                        withdrawal.status
                      )}`}
                      data-testid={`status-${withdrawal.status}`}
                    >
                      {withdrawal.status}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
