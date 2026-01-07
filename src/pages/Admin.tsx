import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useProducts } from '@/hooks/useProducts';
import { apiRequest } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Shield, Users, RefreshCw, Package, Plus, Upload, Edit, LayoutGrid } from 'lucide-react';
import { format } from 'date-fns';

interface UserProfile {
  id: string;
  userId: string;
  name: string;
  role: 'cashier' | 'manager' | 'admin';
  createdAt: string;
}

export default function Admin() {
  const navigate = useNavigate();
  const { user, loading, isManager, isAdmin } = useAuth();
  const { products, categories, refetch: refetchProducts } = useProducts();
  const { toast } = useToast();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [updatingRole, setUpdatingRole] = useState<string | null>(null);
  
  // Product state
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [newProduct, setNewProduct] = useState({
    name: '',
    price: '',
    categoryId: '',
    stock: '0',
    sku: '',
  });

  // Category state
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [newCategory, setNewCategory] = useState({
    name: '',
    color: 'category-1',
    icon: 'Coffee',
    sortOrder: '0'
  });

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    } else if (!loading && user && !isManager && !isAdmin) {
      toast({
        title: "Access Denied",
        description: "You don't have permission to access this page.",
        variant: "destructive",
      });
      navigate('/');
    }
  }, [user, loading, isManager, isAdmin, navigate, toast]);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await fetch('/api/profiles');
      if (res.ok) {
        const data = await res.json();
        setUsers(data || []);
      }
    } catch (error: any) {
      toast({
        title: "Error loading users",
        description: error.message,
        variant: "destructive",
      });
    }
    setLoadingUsers(false);
  };

  useEffect(() => {
    if (user && (isManager || isAdmin)) {
      fetchUsers();
    }
  }, [user, isManager, isAdmin]);

  const handleRoleChange = async (userId: string, profileId: string, newRole: 'cashier' | 'manager' | 'admin') => {
    setUpdatingRole(profileId);

    try {
      await apiRequest('PATCH', `/api/profiles/${profileId}/role`, { role: newRole });
      toast({
        title: "Role updated",
        description: `User role changed to ${newRole}`,
      });
      await fetchUsers();
    } catch (error: any) {
      toast({
        title: "Error updating role",
        description: error.message,
        variant: "destructive",
      });
    }

    setUpdatingRole(null);
  };

  const handleAddProduct = async () => {
    try {
      if (!newProduct.name || !newProduct.price || !newProduct.categoryId) {
        toast({ title: "Missing fields", description: "Please fill in all required fields", variant: "destructive" });
        return;
      }
      await apiRequest('POST', '/api/products', {
        ...newProduct,
        price: newProduct.price,
        stock: parseInt(newProduct.stock),
      });
      toast({ title: "Product added", description: "Product has been created successfully" });
      setIsAddingProduct(false);
      setNewProduct({ name: '', price: '', categoryId: '', stock: '0', sku: '' });
      refetchProducts();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleUpdateProduct = async () => {
    try {
      await apiRequest('PATCH', `/api/products/${editingProduct.id}`, {
        ...editingProduct,
        stock: parseInt(editingProduct.stock),
      });
      toast({ title: "Product updated", description: "Product has been updated successfully" });
      setEditingProduct(null);
      refetchProducts();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleAddCategory = async () => {
    try {
      if (!newCategory.name) {
        toast({ title: "Missing fields", description: "Please fill in required fields", variant: "destructive" });
        return;
      }
      await apiRequest('POST', '/api/categories', {
        ...newCategory,
        sortOrder: parseInt(newCategory.sortOrder)
      });
      toast({ title: "Category added", description: "Category has been created successfully" });
      setIsAddingCategory(false);
      setNewCategory({ name: '', color: 'category-1', icon: 'Coffee', sortOrder: '0' });
      refetchProducts();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleUpdateCategory = async () => {
    try {
      await apiRequest('PATCH', `/api/categories/${editingCategory.id}`, {
        ...editingCategory,
        sortOrder: parseInt(editingCategory.sortOrder)
      });
      toast({ title: "Category updated", description: "Category has been updated successfully" });
      setEditingCategory(null);
      refetchProducts();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const data = JSON.parse(text);
        if (!Array.isArray(data)) throw new Error("Import file must be a JSON array");
        
        await apiRequest('POST', '/api/products/import', { products: data });
        toast({ title: "Import successful", description: `Imported ${data.length} products` });
        refetchProducts();
      } catch (error: any) {
        toast({ title: "Import failed", description: error.message, variant: "destructive" });
      }
    };
    reader.readAsText(file);
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'admin': return 'destructive';
      case 'manager': return 'default';
      default: return 'secondary';
    }
  };

  if (loading || loadingUsers) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!user || (!isManager && !isAdmin)) return null;

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <Button variant="ghost" size="icon" onClick={() => navigate('/settings')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-primary" />
          <h1 className="text-lg font-bold">Admin Panel</h1>
        </div>
        <div className="flex-1" />
        <Button variant="outline" size="sm" onClick={fetchUsers}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </header>

      <div className="max-w-4xl mx-auto p-4 space-y-8">
        {/* Categories Section */}
        <section className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h2 className="font-semibold flex items-center gap-2">
              <LayoutGrid className="h-5 w-5" />
              Categories
            </h2>
            <Dialog open={isAddingCategory} onOpenChange={setIsAddingCategory}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Category
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Category</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="cat-name">Name</Label>
                    <Input id="cat-name" value={newCategory.name} onChange={e => setNewCategory({...newCategory, name: e.target.value})} />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="cat-sort">Sort Order</Label>
                    <Input id="cat-sort" type="number" value={newCategory.sortOrder} onChange={e => setNewCategory({...newCategory, sortOrder: e.target.value})} />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddingCategory(false)}>Cancel</Button>
                  <Button onClick={handleAddCategory}>Create Category</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead>Sort Order</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell className="font-medium">{category.name}</TableCell>
                    <TableCell>{category.sortOrder}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => setEditingCategory(category)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>

        {/* Edit Category Dialog */}
        <Dialog open={!!editingCategory} onOpenChange={() => setEditingCategory(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Category</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-cat-name">Name</Label>
                <Input id="edit-cat-name" value={editingCategory?.name || ''} onChange={e => setEditingCategory({...editingCategory, name: e.target.value})} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-cat-sort">Sort Order</Label>
                <Input id="edit-cat-sort" type="number" value={editingCategory?.sortOrder || '0'} onChange={e => setEditingCategory({...editingCategory, sortOrder: e.target.value})} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingCategory(null)}>Cancel</Button>
              <Button onClick={handleUpdateCategory}>Update Category</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Products Section */}
        <section className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h2 className="font-semibold flex items-center gap-2">
              <Package className="h-5 w-5" />
              Products
            </h2>
            <div className="flex gap-2">
              <div className="relative">
                <Input
                  type="file"
                  accept=".json"
                  className="hidden"
                  id="import-json"
                  onChange={handleImport}
                />
                <Button variant="outline" size="sm" asChild>
                  <label htmlFor="import-json" className="cursor-pointer">
                    <Upload className="h-4 w-4 mr-2" />
                    Import JSON
                  </label>
                </Button>
              </div>
              <Dialog open={isAddingProduct} onOpenChange={setIsAddingProduct}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Product
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Product</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="name">Name</Label>
                      <Input id="name" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="price">Price</Label>
                        <Input id="price" type="number" step="0.01" value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: e.target.value})} />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="stock">Stock</Label>
                        <Input id="stock" type="number" value={newProduct.stock} onChange={e => setNewProduct({...newProduct, stock: e.target.value})} />
                      </div>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="category">Category</Label>
                      <Select value={newProduct.categoryId} onValueChange={val => setNewProduct({...newProduct, categoryId: val})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map(cat => (
                            <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="sku">SKU (Optional)</Label>
                      <Input id="sku" value={newProduct.sku} onChange={e => setNewProduct({...newProduct, sku: e.target.value})} />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsAddingProduct(false)}>Cancel</Button>
                    <Button onClick={handleAddProduct}>Create Product</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>${Number(product.price).toFixed(2)}</TableCell>
                    <TableCell>{product.stock}</TableCell>
                    <TableCell>
                      {categories.find(c => c.id === product.categoryId)?.name || 'Unknown'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => setEditingProduct(product)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>

        {/* Edit Product Dialog */}
        <Dialog open={!!editingProduct} onOpenChange={() => setEditingProduct(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Product</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input id="edit-name" value={editingProduct?.name || ''} onChange={e => setEditingProduct({...editingProduct, name: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-price">Price</Label>
                  <Input id="edit-price" type="number" step="0.01" value={editingProduct?.price || ''} onChange={e => setEditingProduct({...editingProduct, price: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-stock">Stock</Label>
                  <Input id="edit-stock" type="number" value={editingProduct?.stock || '0'} onChange={e => setEditingProduct({...editingProduct, stock: e.target.value})} />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-category">Category</Label>
                <Select value={editingProduct?.categoryId || ''} onValueChange={val => setEditingProduct({...editingProduct, categoryId: val})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-sku">SKU</Label>
                <Input id="edit-sku" value={editingProduct?.sku || ''} onChange={e => setEditingProduct({...editingProduct, sku: e.target.value})} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingProduct(null)}>Cancel</Button>
              <Button onClick={handleUpdateProduct}>Update Product</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Users Section */}
        <section className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="p-4 border-b border-border">
            <h2 className="font-semibold flex items-center gap-2">
              <Users className="h-5 w-5" />
              User Management
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Manage user roles and permissions
            </p>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((profile) => (
                  <TableRow key={profile.id}>
                    <TableCell className="font-medium">{profile.name}</TableCell>
                    <TableCell>
                      <Badge variant={getRoleBadgeVariant(profile.role)}>
                        {profile.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(profile.createdAt), 'MMM d, yyyy')}
                    </TableCell>
                    <TableCell className="text-right">
                      {isAdmin ? (
                        <Select
                          value={profile.role}
                          onValueChange={(value: 'cashier' | 'manager' | 'admin') => 
                            handleRoleChange(profile.userId, profile.id, value)
                          }
                          disabled={updatingRole === profile.id}
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="cashier">Cashier</SelectItem>
                            <SelectItem value="manager">Manager</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className="text-sm text-muted-foreground">
                          View only
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>

        {/* Info */}
        <section className="bg-muted/50 rounded-xl p-4">
          <h3 className="font-medium text-sm mb-2">Role Permissions</h3>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li><strong>Cashier:</strong> Process transactions, view products</li>
            <li><strong>Manager:</strong> All cashier permissions + manage products, void/refund transactions</li>
            <li><strong>Admin:</strong> All manager permissions + manage users and roles</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
