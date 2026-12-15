import Navbar from './Navbar';
import Footer from './Footer';
import BottomNavBar from './BottomNavBar';

export default function PublicLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 pb-20">
      <Navbar />
      <main className="relative z-10 flex-1">{children}</main>
      <Footer />
      <BottomNavBar />
    </div>
  );
}
