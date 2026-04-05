import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Trash2, Edit, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Puzzle {
  id: string;
  puzzle_id: string;
  category: string;
  theme: string;
  grid_size: number;
}

export default function PuzzleList() {
  const [puzzles, setPuzzles] = useState<Puzzle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPuzzles();
  }, []);

  async function fetchPuzzles() {
    setLoading(true);
    const { data, error } = await supabase.from('puzzles').select('*').order('puzzle_id', { ascending: true });
    if (error) console.error('Error fetching puzzles:', error);
    else setPuzzles(data || []);
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this puzzle?')) return;
    const { error } = await supabase.from('puzzles').delete().eq('id', id);
    if (error) {
      alert('Error deleting puzzle');
    } else {
      fetchPuzzles();
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 sm:p-8 min-h-full">
      <h2 className="text-xl md:text-2xl font-bold text-slate-800 mb-6 drop-shadow-sm">Manage Puzzles</h2>
      
      {loading ? (
        <div className="flex justify-center items-center h-32">
          <Loader2 className="animate-spin text-slate-400" size={32} />
        </div>
      ) : (
        <>
          {/* Mobile View: Cards */}
          <div className="grid gap-4 md:hidden">
            {puzzles.map((puzzle) => (
              <div key={puzzle.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-all duration-300 transform hover:-translate-y-1 flex flex-col gap-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-bold text-slate-800 block text-lg">{puzzle.puzzle_id}</span>
                  </div>
                  <div className="flex gap-2">
                    <Link to={`/edit/${puzzle.id}`} className="text-indigo-600 hover:text-white bg-indigo-50 hover:bg-indigo-500 transition-all duration-300 p-2 rounded-lg inline-block">
                      <Edit size={16} />
                    </Link>
                    <button 
                      onClick={() => handleDelete(puzzle.id)} 
                      className="text-red-500 hover:text-white transition-all duration-300 bg-red-50 hover:bg-red-500 p-2 rounded-lg"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mt-1">
                  <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-semibold border border-green-200">
                    {puzzle.category}
                  </span>
                  <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold border border-blue-200">
                    {puzzle.theme}
                  </span>
                  <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-semibold border border-slate-200">
                    {puzzle.grid_size} x {puzzle.grid_size}
                  </span>
                </div>
              </div>
            ))}
            {puzzles.length === 0 && (
              <div className="text-center text-slate-400 py-8 bg-slate-50 rounded-lg">
                No puzzles found. Create one to get started!
              </div>
            )}
          </div>

          {/* Desktop View: Table */}
          <div className="hidden md:block overflow-x-auto rounded-lg border border-slate-200 shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-left font-medium text-slate-500 uppercase tracking-wider">Puzzle ID</th>
                  <th className="px-6 py-4 text-left font-medium text-slate-500 uppercase tracking-wider">Category</th>
                  <th className="px-6 py-4 text-left font-medium text-slate-500 uppercase tracking-wider">Theme</th>
                  <th className="px-6 py-4 text-left font-medium text-slate-500 uppercase tracking-wider">Grid Size</th>
                  <th className="px-6 py-4 text-right font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {puzzles.map((puzzle) => (
                  <tr key={puzzle.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-slate-800 font-medium">
                      {puzzle.puzzle_id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-slate-600">
                      <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-semibold">
                        {puzzle.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-slate-600">
                      <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold">
                        {puzzle.theme}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-slate-600">
                      {puzzle.grid_size} x {puzzle.grid_size}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium flex justify-end gap-3">
                      <Link to={`/edit/${puzzle.id}`} className="text-indigo-600 hover:text-white transition-all duration-300 bg-indigo-50 hover:bg-indigo-500 p-2 rounded-md hover:-translate-y-0.5 inline-block">
                        <Edit size={16} />
                      </Link>
                      <button 
                        onClick={() => handleDelete(puzzle.id)} 
                        className="text-red-500 hover:text-white transition-all duration-300 bg-red-50 hover:bg-red-500 p-2 rounded-md hover:-translate-y-0.5"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
                {puzzles.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                      No puzzles found. Create one to get started!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
