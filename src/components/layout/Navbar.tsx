import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';
import { LogOut, PanelLeftClose, Menu } from 'lucide-react';

interface NavbarProps {
  isSidebarCollapsed: boolean;
  onToggleSidebar: () => void;
}

function getInitials(name?: string | null) {
  if (!name) return 'U';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');
}

function getPageTitle(pathname: string, isPengurus: boolean): string {
  if (pathname.startsWith('/pengurus/dashboard')) return 'Ringkasan Pengurus';
  if (pathname.startsWith('/pengurus/anggota/')) return 'Detail Anggota';
  if (pathname.startsWith('/pengurus/anggota')) return 'Kelola Anggota';
  if (pathname.startsWith('/pengurus/transaksi-belanja')) return 'Transaksi Belanja';
  if (pathname.startsWith('/pengurus/permohonan')) return 'Permohonan Layanan';
  if (pathname.startsWith('/pengurus/helpdesk')) return 'Helpdesk & Chat';
  if (pathname.startsWith('/dashboard')) return 'Beranda Anggota';
  if (pathname.startsWith('/simpanan')) return 'Riwayat Simpanan';
  if (pathname.startsWith('/belanja')) return 'Riwayat Belanja';
  if (pathname.startsWith('/profil')) return 'Profil Saya';
  if (pathname.startsWith('/bantuan/chat')) return 'Layanan Chat Bantuan';
  if (pathname.startsWith('/bantuan')) return isPengurus ? 'Panduan Pengurus' : 'Pusat Bantuan & FAQ';
  if (pathname.startsWith('/pinjaman')) return 'Pinjaman';
  return isPengurus ? 'Ringkasan Pengurus' : 'Beranda Anggota';
}

export function Navbar({ isSidebarCollapsed, onToggleSidebar }: NavbarProps) {
  const { session, profile, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isPengurus = profile?.role === 'pengurus';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const displayName = profile?.nama || session?.user.email || 'Pengguna';
  const pageTitle = getPageTitle(pathname, isPengurus);

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E5E7EB] px-4 lg:px-6 flex items-center justify-between gap-4">
      {/* Left: Toggle + Breadcrumb / Active Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          id="sidebar-toggle-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle Sidebar"
          title="Toggle Sidebar"
          className={cn(
            'p-2 -ml-1 rounded-lg text-[#6B7280] hover:bg-gray-100 hover:text-[#1F2937] transition-colors focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20',
            isSidebarCollapsed && 'lg:hidden'
          )}
        >
          <PanelLeftClose className="w-5 h-5 hidden lg:block" />
          <Menu className="w-5 h-5 lg:hidden" />
        </button>

        <div
          id="header-nav-divider"
          className={cn(
            'h-5 w-px bg-[#E5E7EB] hidden sm:block',
            isSidebarCollapsed && 'lg:hidden'
          )}
        />

        <div className="flex items-center gap-2 min-w-0">
          <span className="hidden sm:inline text-xs font-medium text-[#6B7280]">
            {isPengurus ? 'Portal Pengurus' : 'Portal Anggota'}
          </span>
          <span className="hidden sm:inline text-xs text-gray-300">/</span>
          <h2 className="text-sm sm:text-base font-bold text-[#1F2937] tracking-tight truncate">
            {pageTitle}
          </h2>
        </div>
      </div>

      {/* Right: Divider, Profile (Avatar + Name), Minimalist Logout */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
        <div className="h-6 w-px bg-[#E5E7EB]" />

        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#C8102E] text-white flex items-center justify-center text-xs font-bold shadow-xs shrink-0">
            {getInitials(displayName)}
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-sm font-semibold text-[#1F2937]">{displayName}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Keluar"
          title="Keluar"
          className="p-2 rounded-lg text-[#6B7280] hover:bg-[#FDEAEC] hover:text-[#C8102E] transition-colors"
        >
          <LogOut className="w-5 h-5 block" />
        </button>
      </div>
    </header>
  );
}
