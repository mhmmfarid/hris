import type { AppScreen } from '../types/hr';

interface PrototypeNavBarProps {
  currentScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
}

const FLOW_LINKS: { screen: AppScreen; label: string }[] = [
  { screen: 'register', label: 'Daftar' },
  { screen: 'gmail-activation', label: 'Gmail Aktivasi' },
  { screen: 'account-active', label: 'Status Aktif' },
  { screen: 'gmail-credentials', label: 'Gmail Kredensial' },
  { screen: 'login', label: 'Masuk' },
];

export function PrototypeNavBar({ currentScreen, onNavigate }: PrototypeNavBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate('hr-dashboard')}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-700 transition-colors cursor-pointer"
        >
          LokaHR
        </button>

        <nav
          aria-label="Alur registrasi dan email"
          className="hidden md:flex items-center gap-6 overflow-x-auto"
        >
          {FLOW_LINKS.map((item) => {
            const active = currentScreen === item.screen;
            return (
              <button
                key={item.screen}
                type="button"
                onClick={() => onNavigate(item.screen)}
                aria-current={active ? 'page' : undefined}
                className={`text-sm font-medium whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'text-blue-700 border-blue-700'
                    : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('hr-dashboard')}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Beranda HR
          </button>
        </div>
      </div>

      {/* Compact mobile horizontal nav */}
      <nav
        aria-label="Navigasi alur seluler"
        className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto bg-white"
      >
        {FLOW_LINKS.map((item) => {
          const active = currentScreen === item.screen;
          return (
            <button
              key={item.screen}
              type="button"
              onClick={() => onNavigate(item.screen)}
              className={`text-xs font-medium whitespace-nowrap shrink-0 py-1 cursor-pointer ${
                active ? 'text-blue-700 font-semibold' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
