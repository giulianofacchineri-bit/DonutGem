import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Copy, Check } from "lucide-react";
import { useState } from "react";
import type { User } from "@shared/schema";

const depositSchema = z.object({
  amount: z.number().min(100000, "Minimum deposit is $100,000"),
});

type DepositFormData = z.infer<typeof depositSchema>;

export default function Deposit() {
  const [copied, setCopied] = useState(false);
  const { data: user } = useQuery<User>({ queryKey: ["/api/user"] });

  const form = useForm<DepositFormData>({
    resolver: zodResolver(depositSchema),
    defaultValues: {
      amount: 100000,
    },
  });

  const onSubmit = (data: DepositFormData) => {
    // This shows the player the deposit amount they requested
    // The actual credit happens when Minecraft API confirms the transaction
    alert(`Deposit request of $${data.amount} created.\n\nSend payment to: Zyxify_\n\nYou have 5 minutes to complete the payment in Minecraft.`);
  };

  const apiEndpoint = `${window.location.origin}/api/minecraft/deposit-confirm`;

  const copyToClipboard = () => {
    const text = `curl -X POST ${apiEndpoint} -H "Content-Type: application/json" -d '{"username":"PLAYER_NAME","amount":10.00,"apiKey":"YOUR_API_KEY"}'`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold mb-2">Deposit Funds</h1>
        <p className="text-muted-foreground">
          Pay in-game on Donut SMP Minecraft server to deposit funds
        </p>
      </div>

      <div className="grid gap-6">
        {/* Deposit Form */}
        <Card className="max-w-lg">
          <CardHeader>
            <CardTitle>Request Deposit</CardTitle>
            <CardDescription>
              Enter amount and complete payment in Minecraft
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Deposit Amount ($)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0.01"
                          placeholder="10.00"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value))}
                          data-testid="input-deposit-amount"
                        />
                      </FormControl>
                      <FormDescription>
                        $100,000 minimum
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full"
                  disabled={form.formState.isSubmitting}
                  data-testid="button-request-deposit"
                >
                  {form.formState.isSubmitting && (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  )}
                  Request Deposit
                </Button>

                <div className="bg-primary/10 border border-primary/20 rounded-md p-3 text-sm">
                  <p className="font-semibold mb-2">How it works:</p>
                  <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                    <li>Enter amount and click "Request Deposit"</li>
                    <li>Join Donut SMP Minecraft server</li>
                    <li>Send payment to <span className="font-semibold text-primary">Zyxify_</span></li>
                    <li>Your balance updates instantly</li>
                  </ol>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>

      {/* Account Status */}
      <Card>
        <CardHeader>
          <CardTitle>Account Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-sm text-muted-foreground">Username</p>
              <p className="text-2xl font-bold" data-testid="text-account-username">
                {user?.username}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Current Balance</p>
              <p className="text-2xl font-bold text-primary" data-testid="text-current-balance">
                ${parseFloat(user?.balance || "0").toFixed(2)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
