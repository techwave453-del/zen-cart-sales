import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type Product, type Category } from "../../shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export function useProducts() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const productsQuery = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const categoriesQuery = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const updateStockMutation = useMutation({
    mutationFn: async ({ productId, stock }: { productId: string; stock: number }) => {
      const res = await apiRequest("PATCH", `/api/products/${productId}`, { stock });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    products: productsQuery.data || [],
    categories: categoriesQuery.data || [],
    loading: productsQuery.isLoading || categoriesQuery.isLoading,
    refetch: () => {
      productsQuery.refetch();
      categoriesQuery.refetch();
    },
    updateStock: (productId: string, stock: number) => updateStockMutation.mutateAsync({ productId, stock }),
    decrementStock: async (productId: string, quantity: number) => {
      const product = productsQuery.data?.find(p => p.id === productId);
      if (!product) return false;
      const newStock = Math.max(0, product.stock - quantity);
      await updateStockMutation.mutateAsync({ productId, stock: newStock });
      return true;
    },
  };
}
