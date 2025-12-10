import React, { useState } from 'react';
import { LogOut, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { api, logout, getUser, setUser } from '../utils/auth';

const Navbar = () => {
  const [userData, setUserData] = useState(() => getUser());
  const [profileOpen, setProfileOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileData, setProfileData] = useState({
    name: getUser()?.name || '',
    password: ''
  });

  const handleLogout = () => {
    logout();
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!profileData.name && !profileData.password) {
      toast.error('Isi nama baru atau password');
      return;
    }
    setSaving(true);
    try {
      const payload = {};
      if (profileData.name) payload.name = profileData.name;
      if (profileData.password) payload.password = profileData.password;
      const res = await api.put('/auth/profile', payload);
      const updatedUser = { ...userData, ...res.data };
      setUser(updatedUser);
      setUserData(updatedUser);
      toast.success('Profil diperbarui');
      setProfileOpen(false);
      setProfileData({ name: updatedUser.name || '', password: '' });
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Gagal memperbarui profil');
    } finally {
      setSaving(false);
    }
  };

  const getRoleLabel = (role) => {
    if (role === 'masyarakat') return 'Masyarakat';
    if (role === 'petugas') return 'Petugas';
    if (role === 'admin') return 'Admin';
    return role;
  };

  return (
    <nav className="bg-white border-b border-stone-200 shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
              <Trash2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-heading font-semibold text-primary">EcoTrack</h1>
              <p className="text-xs text-text-muted">{getRoleLabel(userData?.role)}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
              <DialogTrigger asChild>
                <button className="text-right hidden sm:block text-left" aria-label="Ubah profil">
                  <p className="text-sm font-medium text-text-primary hover:text-primary transition">{userData?.name}</p>
                  <p className="text-xs text-text-muted">{userData?.email}</p>
                </button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Ubah Profil</DialogTitle>
                  <DialogDescription>Perbarui nama tampilan dan password Anda.</DialogDescription>
                </DialogHeader>
                <form className="space-y-4" onSubmit={handleProfileSave}>
                  <div className="space-y-2">
                    <Label htmlFor="profile-name">Nama</Label>
                    <Input
                      id="profile-name"
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                      placeholder="Nama Anda"
                      className="bg-stone-50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="profile-password">Password baru</Label>
                    <Input
                      id="profile-password"
                      type="password"
                      value={profileData.password}
                      onChange={(e) => setProfileData({ ...profileData, password: e.target.value })}
                      placeholder="Biarkan kosong jika tidak diubah"
                      className="bg-stone-50"
                    />
                  </div>
                  <Button type="submit" className="w-full bg-primary text-white" disabled={saving}>
                    {saving ? 'Menyimpan...' : 'Simpan perubahan'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
            <Button
              onClick={handleLogout}
              variant="ghost"
              size="sm"
              className="hover:bg-emerald-50 text-emerald-800"
              data-testid="logout-button"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Keluar
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;