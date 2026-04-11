import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, PlusCircle, Menu, X, LogOut } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import PuzzleList from './components/PuzzleList';
import AddPuzzle from './components/AddPuzzle';
import Login from './components/Login';

function AppContent() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location]);

  return (
    <div className="flex bg-slate-50 min-h-screen w-full relative overflow-hidden">
      
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="md:hidden fixed inset-0 bg-slate-900/50 z-40 backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed md:relative top-0 left-0 h-full z-50
        w-64 bg-slate-900 text-white flex flex-col items-center py-8 
        transform transition-transform duration-300 ease-in-out shadow-2xl
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="flex justify-between items-center w-full px-6 mb-12">
          <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-blue-500">
            Crossword
          </h1>
          <button 
            className="md:hidden text-slate-300 hover:text-white"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <X size={24} />
          </button>
        </div>
        <nav className="w-full flex-1">
          <Link to="/" className={`flex items-center px-8 py-4 w-full gap-3 transition-all duration-300 ${location.pathname === '/' ? 'bg-slate-800 text-white border-l-4 border-green-400' : 'text-slate-300 hover:text-white hover:bg-slate-800 hover:pl-10 border-l-4 border-transparent'}`}>
            <LayoutDashboard size={20} />
            <span>All Puzzles</span>
          </Link>
          <Link to="/add" className={`flex items-center px-8 py-4 w-full gap-3 transition-all duration-300 ${location.pathname === '/add' ? 'bg-slate-800 text-white border-l-4 border-blue-400' : 'text-slate-300 hover:text-white hover:bg-slate-800 hover:pl-10 border-l-4 border-transparent'}`}>
            <PlusCircle size={20} />
            <span>Add Puzzle</span>
          </Link>
        </nav>

        <div className="w-full">
          <button 
            onClick={() => supabase.auth.signOut()}
            className="flex items-center px-8 py-4 w-full gap-3 text-slate-300 hover:text-rose-400 hover:bg-slate-800 hover:pl-10 transition-all duration-300 border-l-4 border-transparent hover:border-rose-400 cursor-pointer"
          >
            <LogOut size={20} />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 bg-slate-50 relative flex flex-col min-h-screen md:min-h-0 min-w-0">
        {/* Header */}
        <header className="absolute top-0 w-full h-16 bg-white/70 backdrop-blur-md border-b border-gray-200 z-10 flex items-center px-4 md:px-8 shrink-0">
          <button 
            className="md:hidden mr-4 text-slate-600 hover:text-slate-900"
            onClick={() => setIsMobileMenuOpen(true)}
          >
            <Menu size={24} />
          </button>
          <h2 className="text-lg md:text-xl font-semibold text-slate-700">Management Console</h2>
        </header>
        
        {/* Scrollable Routing Area */}
        <div className="pt-20 px-4 md:px-8 pb-10 flex-1 overflow-x-hidden overflow-y-auto">
          <Routes>
            <Route path="/" element={<PuzzleList />} />
            <Route path="/add" element={<AddPuzzle />} />
            <Route path="/edit/:id" element={<AddPuzzle />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    import('./lib/supabase').then(({ supabase }) => {
      supabase.auth.getSession().then(({ data: { session } }) => {
        setIsAuthenticated(!!session);
        setLoading(false);
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        setIsAuthenticated(!!session);
      });

      return () => subscription.unsubscribe();
    });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <Router>
      <div className="min-h-screen w-full relative">
        <AppContent />
      </div>
    </Router>
  );
}

export default App;
