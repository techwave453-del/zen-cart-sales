import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { type Profile } from '../../shared/schema';

export function useAuth() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    // Basic auth check
    const storedUser = localStorage.getItem('auth_user');
    if (storedUser) {
      const parsed = JSON.parse(storedUser);
      setUser(parsed);
      setProfile(parsed);
    }
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const res = await apiRequest("POST", "/api/login", { email, password });
      const data = await res.json();
      
      // Fetch the full profile from the server to get the correct role
      const profileRes = await fetch(`/api/profiles`);
      
      // Check if the response is ok before parsing
      if (!profileRes.ok) {
        throw new Error('Failed to fetch profiles');
      }
      
      const allProfiles = await profileRes.json();
      
      // Ensure allProfiles is an array before calling find
      const userProfile = Array.isArray(allProfiles) 
        ? allProfiles.find((p: any) => p.userId === data.id) 
        : null;
      
      const fullUserData = { ...data, role: userProfile?.role || 'cashier' };
      
      setUser(fullUserData);
      setProfile(fullUserData);
      localStorage.setItem('auth_user', JSON.stringify(fullUserData));
      return { error: null };
    } catch (error: any) {
      toast({
        title: 'Sign in failed',
        description: error.message,
        variant: 'destructive',
      });
      return { error };
    }
  };

  const signUp = async (email: string, password: string, name: string, role: 'cashier' | 'manager' = 'cashier') => {
    try {
      const res = await apiRequest("POST", "/api/signup", { email, password, name, role });
      const data = await res.json();
      toast({
        title: 'Account created',
        description: 'You can now sign in with your credentials.',
      });
      return { error: null };
    } catch (error: any) {
      toast({
        title: 'Sign up failed',
        description: error.message,
        variant: 'destructive',
      });
      return { error };
    }
  };

  const signOut = async () => {
    localStorage.removeItem('auth_user');
    setUser(null);
    setProfile(null);
  };

  const isManager = profile?.role === 'manager' || profile?.role === 'admin';
  const isAdmin = profile?.role === 'admin';

  return {
    user,
    session: user,
    profile,
    loading,
    signIn,
    signUp,
    signOut,
    isManager,
    isAdmin,
  };
}
