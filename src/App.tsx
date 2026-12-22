import { AppShell } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/Primitives';
import { BerandaPage } from './pages/BerandaPage';
import { CutiPage } from './pages/CutiPage';
import { KaryawanPage } from './pages/KaryawanPage';
import { KehadiranPage } from './pages/KehadiranPage';
import { LaporanPage } from './pages/LaporanPage';
import { OrganisasiPage } from './pages/OrganisasiPage';
import { PengaturanPage } from './pages/PengaturanPage';
import { PersetujuanPage } from './pages/PersetujuanPage';
import { useHrisStore } from './state/useHrisStore';

export default function App() {
  const store = useHrisStore();

  const renderPage = () => {
    switch (store.activeSection) {
      case 'beranda':
        return <BerandaPage store={store} />;
      case 'karyawan':
        return <KaryawanPage store={store} />;
      case 'organisasi':
        return <OrganisasiPage store={store} />;
      case 'kehadiran':
        return <KehadiranPage store={store} />;
      case 'cuti':
        return <CutiPage store={store} />;
      case 'persetujuan':
        return <PersetujuanPage store={store} />;
      case 'laporan':
        return <LaporanPage store={store} />;
      case 'pengaturan':
        return <PengaturanPage store={store} />;
    }
  };

  return (
    <>
      <AppShell store={store}>{renderPage()}</AppShell>
      <ToastContainer toasts={store.toasts} onDismiss={store.dismissToast} />
    </>
  );
}
