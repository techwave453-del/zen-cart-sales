import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type Transaction, type TransactionItem } from "../../shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export function useDbTransactions() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const transactionsQuery = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
  });

  const createTransactionMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/transactions", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Transaction failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await apiRequest("PATCH", `/api/transactions/${id}/status`, { status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
    },
  });

  return {
    transactions: transactionsQuery.data || [],
    loading: transactionsQuery.isLoading,
    createTransaction: (data: any) => createTransactionMutation.mutateAsync(data),
    updateTransactionStatus: (id: string, status: string) => updateStatusMutation.mutateAsync({ id, status }),
    getDailySummary: () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const todayTransactions = (transactionsQuery.data || []).filter(txn => {
        const txnDate = new Date(txn.createdAt);
        txnDate.setHours(0, 0, 0, 0);
        return txnDate.getTime() === today.getTime() && txn.status === 'completed';
      });

      const totalRevenue = todayTransactions.reduce((sum, txn) => sum + Number(txn.total), 0);
      const totalTax = todayTransactions.reduce((sum, txn) => sum + Number(txn.tax), 0);
      const cashTotal = todayTransactions
        .filter(txn => txn.paymentMethod === 'cash')
        .reduce((sum, txn) => sum + Number(txn.total), 0);
      const cardTotal = todayTransactions
        .filter(txn => txn.paymentMethod === 'card')
        .reduce((sum, txn) => sum + Number(txn.total), 0);
      const digitalTotal = todayTransactions
        .filter(txn => txn.paymentMethod === 'digital')
        .reduce((sum, txn) => sum + Number(txn.total), 0);

      return {
        transactionCount: todayTransactions.length,
        totalRevenue,
        totalTax,
        cashTotal,
        cardTotal,
        digitalTotal,
      };
    },
    refetch: transactionsQuery.refetch,
  };
}
