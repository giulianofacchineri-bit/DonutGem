import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Check, X } from "lucide-react";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Withdrawal } from "@shared/schema";

interface PendingWithdrawal extends Withdrawal {
  user?: {
    id: string;
    username: string;
    balance: string;
  };
}

export default function Admin() {
  const { toast } = useToast();

  const { data: withdrawals, isLoading, refetch } = useQuery<PendingWithdrawal[]>({
    queryKey: ["/api/admin/withdrawals"],
    staleTime: 0,
    gcTime: 0,
  });

  const completeMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("POST", `/api/admin/withdrawals/${id}/complete`, {});
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/withdrawals"] });
      refetch();
      toast({
        title: "Marked as completed",
        description: "Withdrawal has been marked as completed",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update withdrawal",
        variant: "destructive",
      });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("POST", `/api/admin/withdrawals/${id}/cancel`, {});
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/withdrawals"] });
      refetch();
      toast({
        title: "Cancelled",
        description: "Withdrawal has been cancelled and refunded",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to cancel withdrawal",
        variant: "destructive",
      });
    },
  });

  const totalPending = withdrawals?.reduce((sum, w) => sum + parseFloat(w.amount), 0) || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild data-testid="button-back">
          <Link href="/">
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-4xl font-bold">Admin Panel</h1>
          <p className="text-muted-foreground">Manage pending withdrawals</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{withdrawals?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Amount</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">${totalPending.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-600">Pending</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pending Withdrawals</CardTitle>
          <CardDescription>Process withdrawal requests from players</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : !withdrawals || withdrawals.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No pending withdrawals</p>
            </div>
          ) : (
            <div className="space-y-3">
              {withdrawals.map((withdrawal) => (
                <div
                  key={withdrawal.id}
                  className="flex items-center justify-between p-4 rounded-lg border bg-card hover-elevate"
                  data-testid={`withdrawal-admin-${withdrawal.id}`}
                >
                  <div className="flex-1">
                    <div className="font-semibold" data-testid={`text-username-${withdrawal.id}`}>
                      {withdrawal.user?.username || "Unknown"}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(withdrawal.createdAt).toLocaleString()}
                    </div>
                  </div>

                  <div className="text-right mr-6">
                    <div className="font-mono font-bold text-primary text-lg" data-testid={`text-amount-${withdrawal.id}`}>
                      ${parseFloat(withdrawal.amount).toLocaleString()}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => completeMutation.mutate(withdrawal.id)}
                      disabled={completeMutation.isPending}
                      className="gap-1"
                      data-testid={`button-complete-${withdrawal.id}`}
                    >
                      <Check className="w-4 h-4" />
                      Complete
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => cancelMutation.mutate(withdrawal.id)}
                      disabled={cancelMutation.isPending}
                      className="gap-1"
                      data-testid={`button-cancel-${withdrawal.id}`}
                    >
                      <X className="w-4 h-4" />
                      Cancel
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
