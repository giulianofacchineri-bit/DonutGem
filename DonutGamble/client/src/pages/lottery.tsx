import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Ticket } from "lucide-react";
import { Link } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import type { LotteryTicket, LotteryDraw } from "@shared/schema";

const TICKET_COST = 2500000; // $2.5M

interface MyTicketsResponse {
  tickets: LotteryTicket[];
  drawDate: string;
}

interface BuyResponse {
  success: boolean;
  newBalance: string;
  ticketsCost: number;
}

export default function Lottery() {
  const [ticketAmount, setTicketAmount] = useState("");
  const { balance, refreshBalance } = useAuth();
  const { toast } = useToast();

  const { data: myTicketsData } = useQuery<MyTicketsResponse>({
    queryKey: ["/api/lottery/my-tickets"],
  });

  const { data: drawResult } = useQuery<LotteryDraw | null>({
    queryKey: ["/api/lottery/draw"],
  });

  const buyMutation = useMutation({
    mutationFn: async (tickets: number) => {
      const response = await apiRequest("POST", "/api/lottery/buy-tickets", { tickets });
      return response.json();
    },
    onSuccess: (data: BuyResponse) => {
      refreshBalance();
      queryClient.invalidateQueries({ queryKey: ["/api/lottery/my-tickets"] });
      setTicketAmount("");
      
      toast({
        title: "Tickets Purchased!",
        description: `You bought ${parseInt(ticketAmount)} ticket${parseInt(ticketAmount) > 1 ? "s" : ""} for $${(TICKET_COST * parseInt(ticketAmount)).toLocaleString()}`,
        variant: "default",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to buy tickets",
        variant: "destructive",
      });
    },
  });

  const handleBuyTickets = () => {
    const amount = parseInt(ticketAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Invalid amount",
        description: "Please enter a valid number of tickets",
        variant: "destructive",
      });
      return;
    }

    const totalCost = TICKET_COST * amount;
    if (totalCost > parseFloat(balance || "0")) {
      toast({
        title: "Insufficient balance",
        description: `You need $${totalCost.toLocaleString()} but only have $${parseFloat(balance || "0").toLocaleString()}`,
        variant: "destructive",
      });
      return;
    }

    buyMutation.mutate(amount);
  };

  const drawDate = myTicketsData?.drawDate ? new Date(myTicketsData.drawDate) : null;
  const drawTimeStr = drawDate ? drawDate.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) : "Today at 3:00 PM EST";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild data-testid="button-back">
          <Link href="/">
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-4xl font-bold">Lottery</h1>
          <p className="text-muted-foreground">Daily draw at 3:00 PM EST</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Buy Lottery Tickets</CardTitle>
            <CardDescription>Each ticket costs $2,500,000</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="ticket-amount">Number of Tickets</Label>
              <Input
                id="ticket-amount"
                type="number"
                placeholder="Enter number of tickets"
                value={ticketAmount}
                onChange={(e) => setTicketAmount(e.target.value)}
                min="1"
                data-testid="input-ticket-amount"
              />
              <div className="text-sm text-muted-foreground">
                {ticketAmount && !isNaN(parseInt(ticketAmount))
                  ? `Total cost: $${(TICKET_COST * parseInt(ticketAmount)).toLocaleString()}`
                  : ""}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setTicketAmount("1")}
                data-testid="button-preset-1"
              >
                1 Ticket
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setTicketAmount("5")}
                data-testid="button-preset-5"
              >
                5 Tickets
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setTicketAmount("10")}
                data-testid="button-preset-10"
              >
                10 Tickets
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setTicketAmount("20")}
                data-testid="button-preset-20"
              >
                20 Tickets
              </Button>
            </div>

            <Button
              className="w-full h-12 text-lg"
              onClick={handleBuyTickets}
              disabled={buyMutation.isPending || !ticketAmount}
              data-testid="button-buy-tickets"
            >
              {buyMutation.isPending ? "Purchasing..." : "Buy Tickets"}
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Ticket className="w-5 h-5" />
                Your Tickets
              </CardTitle>
              <CardDescription>Draw: {drawTimeStr}</CardDescription>
            </CardHeader>
            <CardContent>
              {myTicketsData && myTicketsData.tickets.length > 0 ? (
                <div className="space-y-3">
                  <div className="text-sm text-muted-foreground">
                    You have {myTicketsData.tickets.length} ticket{myTicketsData.tickets.length > 1 ? "s" : ""}
                  </div>
                  <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto">
                    {myTicketsData.tickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        className="p-3 rounded-md bg-card border border-card-border text-center"
                        data-testid={`text-ticket-${ticket.ticketNumber}`}
                      >
                        <div className="font-bold text-primary">#{ticket.ticketNumber}</div>
                        <div className="text-xs text-muted-foreground">Ticket</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No tickets for today's draw yet</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Prize Pool</CardTitle>
              <CardDescription>Grows with each ticket sold</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary font-mono">
                {drawResult && drawResult.prizeAmount
                  ? `$${parseFloat(drawResult.prizeAmount).toLocaleString()}`
                  : "Calculating..."}
              </div>
              {drawResult && drawResult.winnerId ? (
                <div className="mt-4 p-3 rounded-md bg-green-500/10 border border-green-500/30">
                  <div className="text-sm font-semibold text-green-500">Draw Completed!</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Winning ticket: #{drawResult.winningTicketNumber}
                  </div>
                </div>
              ) : (
                <div className="mt-4 p-3 rounded-md bg-primary/10 border border-primary/30">
                  <div className="text-sm font-semibold text-primary">Draw in Progress</div>
                  <div className="text-xs text-muted-foreground mt-1">Results at 3:00 PM EST</div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
