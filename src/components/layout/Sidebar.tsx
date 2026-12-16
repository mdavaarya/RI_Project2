import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';
import {
  LayoutDashboard,
  Wallet,
  UserRound,
  HelpCircle,
  Users,
  Shield,
  CreditCard,
  MessageSquare,
  FileCheck,
  ShoppingBag,
  Menu,
  X,
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  isCollapsed: boolean;
  onClose: () => void;
  onToggleCollapse: () => void;
}

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
}

export function Sidebar({ isOpen, isCollapsed, onClose, onToggleCollapse }: SidebarProps) {
  const { profile } = useAuth();
  const isPengurus = profile?.role === 'pengurus';

  const memberNavItems: NavItem[] = [
    { to: '/dashboard', label: 'Beranda Anggota', icon: LayoutDashboard },
    { to: '/simpanan', label: 'Riwayat Simpanan', icon: Wallet },
    { to: '/belanja', label: 'Riwayat Belanja', icon: ShoppingBag },
    { to: '/profil', label: 'Profil Saya', icon: UserRound },
    { to: '/bantuan/chat', label: 'Layanan Chat Bantuan', icon: MessageSquare },
    { to: '/pinjaman', label: 'Pinjaman (Segera)', icon: CreditCard, disabled: true },
    { to: '/bantuan', label: 'Pusat Bantuan & FAQ', icon: HelpCircle },
  ];

  const pengurusNavItems: NavItem[] = [
    { to: '/pengurus/dashboard', label: 'Ringkasan Pengurus', icon: Shield },
    { to: '/pengurus/anggota', label: 'Kelola Anggota', icon: Users },
    { to: '/pengurus/transaksi-belanja', label: 'Transaksi Belanja', icon: ShoppingBag },
    { to: '/pengurus/permohonan', label: 'Permohonan Layanan', icon: FileCheck },
    { to: '/pengurus/helpdesk', label: 'Helpdesk & Chat', icon: MessageSquare },
    { to: '/bantuan', label: 'Panduan Pengurus', icon: HelpCircle },
  ];

  const navItems = isPengurus ? pengurusNavItems : memberNavItems;

  return (
    <>
      {/* Mobile Sidebar Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-gray-900/40 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* SidebarNavigation */}
      <aside
        id="app-sidebar"
        className={cn(
          'fixed inset-y-0 left-0 z-50 bg-white border-r border-[#E5E7EB] flex flex-col justify-between transition-all duration-300 ease-in-out lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen shrink-0',
          isOpen ? 'translate-x-0 w-64' : '-translate-x-full w-64',
          isCollapsed ? 'lg:w-[72px]' : 'lg:w-64'
        )}
        aria-label="Navigasi Utama"
      >
        <div className="flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
          {/* Sidebar Header: Logo + SIMKOPDES + Desa Mandiri */}
          <div
            className={cn(
              'h-16 px-5 flex items-center justify-between shrink-0 transition-all duration-300',
              isCollapsed && 'lg:px-0 lg:justify-center'
            )}
          >
            <div
              className={cn(
                'flex items-center gap-3 min-w-0',
                isCollapsed && 'lg:hidden'
              )}
            >
              <div className="w-9 h-9 rounded-xl bg-[#C8102E] text-white flex items-center justify-center font-bold text-lg shadow-xs shrink-0">
                S
              </div>
              <div className="min-w-0 whitespace-nowrap">
                <span className="block font-bold text-base tracking-tight text-[#1F2937] leading-tight">
                  SIMKOPDES
                </span>
                <span className="inline-block mt-0.5 px-2 py-0.5 text-[10px] font-semibold bg-gray-100 text-[#6B7280] rounded-md border border-[#E5E7EB]">
                  Desa Mandiri
                </span>
              </div>
            </div>

            {/* Mobile Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Menu"
              className="lg:hidden p-1.5 rounded-lg text-[#6B7280] hover:bg-gray-100 hover:text-[#1F2937] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Desktop Collapsed Toggle Button */}
            {isCollapsed && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Buka Sidebar"
                title="Buka Sidebar"
                className="hidden lg:flex items-center justify-center p-2 rounded-lg text-[#6B7280] hover:bg-gray-100 hover:text-[#1F2937] transition-colors focus:outline-none focus:ring-2 focus:ring-[#C8102E]/20"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Navigation Menu */}
          <div className="p-4 flex-1">
            <p
              className={cn(
                'px-3 mb-3 text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase whitespace-nowrap transition-all duration-200',
                isCollapsed && 'lg:opacity-0 lg:w-0 lg:h-0 lg:overflow-hidden lg:m-0 lg:p-0'
              )}
            >
              {isPengurus ? 'Menu Pengurus Koperasi' : 'Menu Layanan Anggota'}
            </p>

            <nav className="space-y-1.5" aria-label="Navigasi Utama">
              {navItems.map((item) => {
                const Icon = item.icon;

                if (item.disabled) {
                  return (
                    <div
                      key={item.to}
                      title={item.label}
                      className={cn(
                        'flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#6B7280] opacity-60 cursor-not-allowed select-none transition-colors',
                        isCollapsed && 'lg:justify-center lg:px-0 lg:gap-0'
                      )}
                    >
                      <Icon className="w-5 h-5 shrink-0" />
                      <span
                        className={cn(
                          'truncate transition-all duration-200',
                          isCollapsed && 'lg:opacity-0 lg:w-0 lg:h-0 lg:overflow-hidden'
                        )}
                      >
                        {item.label}
                      </span>
                    </div>
                  );
                }

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/bantuan'}
                    onClick={onClose}
                    title={item.label}
                    className={({ isActive }) =>
                      cn(
                        'relative flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-colors',
                        isCollapsed && 'lg:justify-center lg:px-0 lg:gap-0',
                        isActive
                          ? 'font-semibold bg-[#FDEAEC] text-[#C8102E]'
                          : 'font-medium text-[#6B7280] hover:bg-gray-50 hover:text-[#1F2937]'
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#C8102E]" />
                        )}
                        <Icon
                          className={cn(
                            'w-5 h-5 shrink-0',
                            isActive && 'text-[#C8102E]'
                          )}
                        />
                        <span
                          className={cn(
                            'truncate transition-all duration-200',
                            isCollapsed && 'lg:opacity-0 lg:w-0 lg:h-0 lg:overflow-hidden'
                          )}
                        >
                          {item.label}
                        </span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Bottom Cooperative Info Card */}
        <div className="p-4 border-t border-[#E5E7EB]">
          <div
            className={cn(
              'px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-gray-50/80 flex items-center justify-between gap-2 transition-all duration-300',
              isCollapsed && 'lg:justify-center lg:px-0 lg:gap-0'
            )}
            title="Koperasi KDKMP - SIMKOPDES v1.1 (Sistem Aktif)"
          >
            <div
              className={cn(
                'min-w-0 whitespace-nowrap transition-all duration-200',
                isCollapsed && 'lg:opacity-0 lg:w-0 lg:h-0 lg:overflow-hidden'
              )}
            >
              <p className="text-xs font-semibold text-[#1F2937] truncate">Koperasi KDKMP</p>
              <p className="text-[11px] text-[#6B7280] truncate">SIMKOPDES v1.1</p>
            </div>
            <span
              className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
              title="Sistem Aktif"
            />
          </div>
        </div>
      </aside>
    </>
  );
}
