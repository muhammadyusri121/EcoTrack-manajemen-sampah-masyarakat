import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, Leaf, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { api, setAuthToken, setUser, getAuthToken, getUser } from '../utils/auth';

const Login = () => {
  const navigate = useNavigate();
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [registerData, setRegisterData] = useState({
    name: '',
    email: '',
    password: '',
    phone: ''
  });
  const [loading, setLoading] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);

  useEffect(() => {
    const token = getAuthToken();
    const user = getUser();
    if (token && user?.role) {
      if (user.role === 'masyarakat') navigate('/masyarakat');
      else if (user.role === 'petugas') navigate('/petugas');
      else if (user.role === 'admin') navigate('/admin');
    }
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await api.post('/auth/login', loginData);
      setAuthToken(response.data.token);
      setUser(response.data.user);
      toast.success('Login berhasil!');
      
      const role = response.data.user.role;
      if (role === 'masyarakat') navigate('/masyarakat');
      else if (role === 'petugas') navigate('/petugas');
      else if (role === 'admin') navigate('/admin');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login gagal');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { ...registerData, role: 'masyarakat' };
      const response = await api.post('/auth/register', payload);
      setAuthToken(response.data.token);
      setUser(response.data.user);
      toast.success('Registrasi berhasil!');
      
      const role = response.data.user.role;
      if (role === 'masyarakat') navigate('/masyarakat');
      else if (role === 'petugas') navigate('/petugas');
      else if (role === 'admin') navigate('/admin');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registrasi gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-stone-100 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl grid md:grid-cols-2 gap-8 items-center">
        <div className="space-y-6 hidden md:block">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-primary rounded-2xl flex items-center justify-center shadow-floating">
              <Trash2 className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-heading font-semibold text-primary">
              EcoTrack
            </h1>
          </div>
          <h2 className="text-3xl md:text-4xl font-heading font-semibold text-text-primary leading-tight">
            Sistem Manajemen Sampah Masyarakat
          </h2>
          <p className="text-lg text-text-secondary leading-relaxed">
            Platform digital untuk melaporkan, mengelola, dan memantau pengambilan sampah dengan mudah dan efisien.
          </p>
          <div className="flex items-center gap-4 pt-4">
            <div className="flex items-center gap-2">
              <Leaf className="w-5 h-5 text-primary" />
              <span className="text-text-secondary">Ramah Lingkungan</span>
            </div>
            <div className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-primary" />
              <span className="text-text-secondary">Efisien</span>
            </div>
          </div>
        </div>

        <Card className="shadow-floating border-stone-200">
          <CardHeader>
            <CardTitle className="text-2xl font-heading">Selamat Datang</CardTitle>
            <CardDescription>Login atau buat akun baru untuk melanjutkan</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login" data-testid="login-tab">Login</TabsTrigger>
                <TabsTrigger value="register" data-testid="register-tab">Daftar</TabsTrigger>
              </TabsList>
              
              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      data-testid="login-email-input"
                      type="email"
                      placeholder="contoh@email.com"
                      value={loginData.email}
                      onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                      required
                      className="h-12 bg-stone-50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="login-password"
                        data-testid="login-password-input"
                        type={showLoginPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={loginData.password}
                        onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                        required
                        className="h-12 bg-stone-50 pr-12"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        className="absolute inset-y-0 right-3 flex items-center text-text-muted hover:text-text-secondary"
                        aria-label={showLoginPassword ? 'Sembunyikan password' : 'Lihat password'}
                      >
                        {showLoginPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                  <Button
                    type="submit"
                    data-testid="login-submit-button"
                    className="w-full h-12 bg-primary hover:bg-primary/90 text-white rounded-full font-medium shadow-lg shadow-emerald-900/20"
                    disabled={loading}
                  >
                    {loading ? 'Memproses...' : 'Masuk'}
                  </Button>
                </form>
              </TabsContent>
              
              <TabsContent value="register">
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="register-name">Nama Lengkap</Label>
                    <Input
                      id="register-name"
                      data-testid="register-name-input"
                      type="text"
                      placeholder="Nama lengkap Anda"
                      value={registerData.name}
                      onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                      required
                      className="h-12 bg-stone-50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-email">Email</Label>
                    <Input
                      id="register-email"
                      data-testid="register-email-input"
                      type="email"
                      placeholder="contoh@email.com"
                      value={registerData.email}
                      onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                      required
                      className="h-12 bg-stone-50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-phone">Nomor Telepon</Label>
                    <Input
                      id="register-phone"
                      data-testid="register-phone-input"
                      type="tel"
                      placeholder="08xxxxxxxxxx"
                      value={registerData.phone}
                      onChange={(e) => setRegisterData({ ...registerData, phone: e.target.value })}
                      className="h-12 bg-stone-50"
                    />
                  </div>                  <div className="space-y-2">
                    <Label htmlFor="register-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="register-password"
                        data-testid="register-password-input"
                        type={showRegisterPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={registerData.password}
                        onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                        required
                        className="h-12 bg-stone-50 pr-12"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                        className="absolute inset-y-0 right-3 flex items-center text-text-muted hover:text-text-secondary"
                        aria-label={showRegisterPassword ? 'Sembunyikan password' : 'Lihat password'}
                      >
                        {showRegisterPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                  <Button
                    type="submit"
                    data-testid="register-submit-button"
                    className="w-full h-12 bg-primary hover:bg-primary/90 text-white rounded-full font-medium shadow-lg shadow-emerald-900/20"
                    disabled={loading}
                  >
                    {loading ? 'Memproses...' : 'Daftar'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Login;