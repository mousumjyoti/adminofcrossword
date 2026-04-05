import { useState, useMemo, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Save } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

interface Clue {
  number: number;
  direction: 'across' | 'down';
  clue: string;
  answer: string;
  row: number;
  col: number;
}

export default function AddPuzzle() {
  const navigate = useNavigate();
  const { id: editId } = useParams();
  const [originalPuzzleId, setOriginalPuzzleId] = useState('');
  const [loadingEdit, setLoadingEdit] = useState(!!editId);

  const [puzzleId, setPuzzleId] = useState('');
  const [theme, setTheme] = useState('');
  const [category, setCategory] = useState('');
  const [gridRows, setGridRows] = useState<number>(10);
  const [gridCols, setGridCols] = useState<number>(10);
  
  // Derive effective category based on theme
  const isThemeBased = theme.trim().length > 0;
  const effectiveCategory = isThemeBased ? 'বিষয়ভিত্তিক' : category;
  
  // grid holds characters or '#' for blocked
  const [grid, setGrid] = useState<string[][]>(() => 
    Array(10).fill(null).map(() => Array(10).fill(""))
  );
  
  const [clueTexts, setClueTexts] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!editId) return;
    
    async function fetchPuzzleData() {
      try {
        const { data: puzzle, error: puzzleError } = await supabase
          .from('puzzles')
          .select('*')
          .eq('id', editId)
          .single();
        
        if (puzzleError) throw puzzleError;

        setOriginalPuzzleId(puzzle.puzzle_id);
        setPuzzleId(puzzle.puzzle_id);
        const isThemeBased = puzzle.category === 'বিষয়ভিত্তিক';
        if (isThemeBased) {
          setTheme(puzzle.theme || '');
          setCategory('বিষয়ভিত্তিক');
        } else {
          setTheme(puzzle.theme || '');
          setCategory(puzzle.category);
        }
        setGridRows(puzzle.grid_size);
        setGridCols(puzzle.grid_size);

        const { data: clues, error: cluesError } = await supabase
          .from('clues')
          .select('*')
          .eq('puzzle_id', puzzle.puzzle_id);
        
        if (cluesError) throw cluesError;

        const newGrid = Array(puzzle.grid_size).fill(null).map(() => Array(puzzle.grid_size).fill('#'));
        const newClueTexts: Record<string, string> = {};

        clues?.forEach(clue => {
          const { direction, row, col, answer, clue: clueText, number } = clue;
          newClueTexts[`${direction}-${number}`] = clueText;

          const segmenter = new Intl.Segmenter('as', { granularity: 'grapheme' });
          const chars = Array.from(segmenter.segment(answer)).map(s => s.segment);
          
          let r = row;
          let c = col;
          
          for (let i = 0; i < chars.length; i++) {
            if (r < puzzle.grid_size && c < puzzle.grid_size) {
               newGrid[r][c] = chars[i];
            }
            if (direction === 'across') c++;
            else r++;
          }
        });
        
        setGrid(newGrid);
        setClueTexts(newClueTexts);
      } catch (err) {
        console.error("Error loading puzzle", err);
        alert("Error loading puzzle for editing.");
      } finally {
        setLoadingEdit(false);
      }
    }
    
    fetchPuzzleData();
  }, [editId]);

  // Resize grid when gridRows or gridCols changes
  useEffect(() => {
    setGrid(old => {
      if (old.length === gridRows && old[0]?.length === gridCols) return old;

      const newGrid = Array(gridRows).fill(null).map(() => Array(gridCols).fill(""));
      for(let r = 0; r < Math.min(old.length, gridRows); r++){
        for(let c = 0; c < Math.min((old[r] || []).length, gridCols); c++) {
          newGrid[r][c] = old[r][c];
        }
      }
      return newGrid;
    });
  }, [gridRows, gridCols]);

  const handleCellChange = (r: number, c: number, value: string) => {
    if (grid[r][c] === '#') return; // Cannot edit blocked cell directly
    const newGrid = [...grid];
    newGrid[r] = [...newGrid[r]];
    newGrid[r][c] = value; // Allow full compound typing length
    setGrid(newGrid);
  };

  // Dropdown options 1-20
  const sizeOptions = Array.from({ length: 20 }, (_, i) => i + 1);

  const toggleBlock = (r: number, c: number) => {
    const newGrid = [...grid];
    newGrid[r] = [...newGrid[r]];
    newGrid[r][c] = newGrid[r][c] === '#' ? '' : '#';
    setGrid(newGrid);
  };

  const computedClues = useMemo(() => {
    const clues: Clue[] = [];
    let number = 1;

    // Use current grid dimensions to avoid out-of-bounds crashes during state updates
    const currentRows = grid.length;
    const currentCols = grid.length > 0 ? (grid[0]?.length ?? 0) : 0;

    for (let r = 0; r < currentRows; r++) {
      for (let c = 0; c < currentCols; c++) {
        if (grid[r][c] === '#') continue;

        let addedClue = false;
        const cellIsLeftEdge = c === 0 || grid[r][c - 1] === '#';
        const cellIsTopEdge = r === 0 || grid[r - 1][c] === '#';

        // Check across
        if (cellIsLeftEdge) {
          let col = c;
          let answer = '';
          while (col < currentCols && grid[r][col] !== '#') {
            answer += grid[r][col] || ' ';
            col++;
          }
          if (col - c > 1) { // Word must be at least 2 letters
            clues.push({ number, direction: 'across', clue: '', answer: answer.trim(), row: r, col: c });
            addedClue = true;
          }
        }

        // Check down
        if (cellIsTopEdge) {
          let row = r;
          let answer = '';
          while (row < currentRows && grid[row][c] !== '#') {
            answer += grid[row][c] || ' ';
            row++;
          }
          if (row - r > 1) { // Word must be at least 2 letters
            clues.push({ number, direction: 'down', clue: '', answer: answer.trim(), row: r, col: c });
            addedClue = true;
          }
        }

        if (addedClue) number++;
      }
    }
    return clues;
  }, [grid]);

  const handleClueTextChange = (key: string, value: string) => {
    setClueTexts(prev => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (editId) {
        // Update existing Puzzle
        const { error: puzzleError } = await supabase
          .from('puzzles')
          .update({ puzzle_id: puzzleId, theme, category: effectiveCategory, grid_size: gridRows })
          .eq('id', editId);
          
        if (puzzleError) throw puzzleError;

        // Delete old clues
        if (originalPuzzleId) {
           await supabase.from('clues').delete().eq('puzzle_id', originalPuzzleId);
        }
        
        // Insert new clues
        if (computedClues.length > 0) {
           const cluesToInsert = computedClues.map(c => {
             const clueKey = `${c.direction}-${c.number}`;
             return {
               ...c,
               clue: clueTexts[clueKey] || `Missing clue for ${c.answer}`,
               puzzle_id: puzzleId 
             };
           });
           const { error: cluesError } = await supabase.from('clues').insert(cluesToInsert);
           if (cluesError) throw cluesError;
        }

        alert('Puzzle successfully updated!');
      } else {
        // 1. Insert Puzzle
        const { data: puzzleData, error: puzzleError } = await supabase
          .from('puzzles')
          .insert([{ puzzle_id: puzzleId, theme, category: effectiveCategory, grid_size: gridRows }])
          .select()
          .single();
        
        if (puzzleError) throw puzzleError;

        // 2. Format and Insert Clues
        if (computedClues.length > 0 && puzzleData) {
           const cluesToInsert = computedClues.map(c => {
             const clueKey = `${c.direction}-${c.number}`;
             return {
               ...c,
               clue: clueTexts[clueKey] || `Missing clue for ${c.answer}`,
               puzzle_id: puzzleId 
             };
           });
           
           const { error: cluesError } = await supabase.from('clues').insert(cluesToInsert);
           if (cluesError) throw cluesError;
        }
        
        alert('Puzzle successfully created!');
      }
      navigate('/');
    } catch (err: any) {
      alert(`Error ${editId ? 'updating' : 'creating'} puzzle: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const acrossClues = computedClues.filter(c => c.direction === 'across');
  const downClues = computedClues.filter(c => c.direction === 'down');

  // Helper for numbering visually on grid
  const getCellNumber = (r: number, c: number) => {
    const clue = computedClues.find(cl => cl.row === r && cl.col === c);
    return clue ? clue.number : null;
  };

  if (loadingEdit) {
    return <div className="flex justify-center items-center h-full p-8 text-slate-500">Loading puzzle data...</div>;
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 sm:p-8 min-h-full w-full">
      <h2 className="text-xl md:text-2xl font-bold text-slate-800 mb-6 border-b pb-4">{editId ? 'Edit Interactive Puzzle' : 'Create Interactive Puzzle'}</h2>
      
      <form onSubmit={handleSubmit} className="flex flex-col-reverse xl:flex-row gap-8 pb-20 max-w-7xl mx-auto">
        
        {/* Left Side: Form Controls and Clues List */}
        <div className="flex flex-col space-y-8 flex-1 min-w-0">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2 gap-6 bg-slate-50 p-6 rounded-lg border border-slate-200 shadow-sm">
               <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Puzzle ID</label>
                  <input required value={puzzleId} onChange={e => setPuzzleId(e.target.value)}
                    className="w-full px-4 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:outline-none" 
                    placeholder="e.g. asm_001" />
               </div>
               <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Level (Category)</label>
                  <select required={!isThemeBased} value={effectiveCategory} onChange={e => setCategory(e.target.value)} disabled={isThemeBased}
                    className={`w-full px-4 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:outline-none ${isThemeBased ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : 'bg-white'}`}>
                    <option value="" disabled={isThemeBased}>Select Level</option>
                    <option value="সহজ">সহজ</option>
                    <option value="সাধাৰণ">সাধাৰণ</option>
                    <option value="কঠিন">কঠিন</option>
                    <option value="অলপ কঠিন">অলপ কঠিন</option>
                    <option value="অতি কঠিন">অতি কঠিন</option>
                    {isThemeBased && <option value="বিষয়ভিত্তিক">বিষয়ভিত্তিক</option>}
                  </select>
               </div>
               <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Theme (Optional)</label>
                  <input value={theme} onChange={e => setTheme(e.target.value)}
                    className="w-full px-4 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:outline-none" 
                    placeholder="e.g. Bihu Special" />
               </div>
               <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Grid Size (Rows & Columns)</label>
                  <select
                    value={gridRows}
                    onChange={e => {
                      const val = parseInt(e.target.value);
                      setGridRows(val);
                      setGridCols(val);
                    }}
                    className="w-full px-4 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                  >
                    {sizeOptions.map(n => (
                      <option key={n} value={n}>{n} x {n}</option>
                    ))}
                  </select>
               </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2 gap-6 bg-slate-50 p-6 rounded-lg border border-slate-200">
               <div>
                  <h3 className="text-xl font-bold border-b border-indigo-200 pb-2 mb-4 text-indigo-900">Across Clues  ( পথালি )</h3>
                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                    {acrossClues.length === 0 && <p className="text-slate-400 text-sm">No across words detected yet.</p>}
                    {acrossClues.map((clue) => {
                      const key = `across-${clue.number}`;
                      return (
                        <div key={key} className="flex flex-col gap-1 p-3 bg-white border border-slate-200 rounded shadow-sm hover:border-indigo-300 transition-colors">
                           <div className="flex justify-between items-center px-1">
                              <span className="font-bold text-slate-700 text-sm">{clue.number}. {clue.answer}</span>
                           </div>
                           <input 
                              type="text" required
                              value={clueTexts[key] || ''}
                              onChange={(e) => handleClueTextChange(key, e.target.value)}
                              placeholder={`Enter clue for "${clue.answer}"`}
                              className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:ring-indigo-500 focus:border-indigo-500"
                           />
                        </div>
                      )
                    })}
                  </div>
               </div>
               
               <div>
                  <h3 className="text-xl font-bold border-b border-emerald-200 pb-2 mb-4 text-emerald-900">Down Clues ( থিয় )</h3>
                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                    {downClues.length === 0 && <p className="text-slate-400 text-sm">No down words detected yet.</p>}
                    {downClues.map((clue) => {
                      const key = `down-${clue.number}`;
                      return (
                        <div key={key} className="flex flex-col gap-1 p-3 bg-white border border-slate-200 rounded shadow-sm hover:border-emerald-300 transition-colors">
                           <div className="flex justify-between items-center px-1">
                              <span className="font-bold text-slate-700 text-sm">{clue.number}. {clue.answer}</span>
                           </div>
                           <input 
                              type="text" required
                              value={clueTexts[key] || ''}
                              onChange={(e) => handleClueTextChange(key, e.target.value)}
                              placeholder={`Enter clue for "${clue.answer}"`}
                              className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:ring-emerald-500 focus:border-emerald-500"
                           />
                        </div>
                      )
                    })}
                  </div>
               </div>
            </div>
            
            <div className="pt-2">
               <button type="submit" disabled={submitting} 
                 className="w-full flex items-center justify-center gap-2 bg-slate-900 text-white px-8 py-4 rounded-xl font-medium shadow-lg hover:shadow-xl hover:bg-slate-800 transition-all duration-300 transform hover:-translate-y-1 active:translate-y-0 text-lg tracking-wide disabled:opacity-70 disabled:hover:translate-y-0">
                 {submitting ? 'Saving...' : <><Save size={20}/> {editId ? 'Update Admin Puzzle' : 'Publish Admin Puzzle'}</>}
               </button>
            </div>
        </div>

        {/* Right Side: Builder Grid */}
        <div className="w-full xl:w-[380px] 2xl:w-[500px]">
           <div className="xl:sticky xl:top-6 bg-white p-6 rounded-xl border-2 border-slate-200 shadow-md">
              <div className="mb-4 flex flex-col items-center">
                 <h3 className="text-lg font-bold text-slate-800">Visual Grid Builder</h3>
                 <p className="text-xs text-slate-500 text-center mt-1">
                   Double-click a cell to block/unblock it. Types characters directly inside cells. Clues generate automatically!
                 </p>
              </div>
              
              <div 
                className="grid bg-slate-800 border-4 border-slate-800 w-full"
                style={{ 
                  gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))`,
                  aspectRatio: `${gridCols} / ${gridRows}`
                }}
              >
                 {grid.map((row, r) => row.map((cellValue, c) => {
                    const isBlocked = cellValue === '#';
                    const num = getCellNumber(r, c);
                    
                    return (
                      <div 
                        key={`${r}-${c}`}
                        className={`relative border border-slate-600 outline-none select-none
                          ${isBlocked ? 'bg-slate-900' : 'bg-white focus-within:ring-2 focus-within:ring-indigo-500'}
                        `}
                        onDoubleClick={() => toggleBlock(r, c)}
                      >
                         {!isBlocked && num && (
                            <span className="absolute top-0 left-0.5 text-[0.6rem] font-bold text-slate-500 z-10 pointer-events-none">
                              {num}
                            </span>
                         )}
                         <input
                           key={isBlocked ? 'blocked' : 'open'}
                           type="text"
                           className={`w-full h-full text-center font-bold text-slate-900 outline-none p-0 m-0 ${isBlocked ? 'hidden' : 'bg-transparent text-sm sm:text-base md:text-xl'}`}
                           defaultValue={isBlocked ? '' : cellValue}
                           onChange={(e) => handleCellChange(r, c, e.target.value)}
                           maxLength={10} // Enough for long conjuncted characters
                           onFocus={(e) => e.target.select()} // Auto-select text so typing immediately replaces old character
                           onKeyDown={(e) => {
                              // Basic arrow navigation
                              let newR = r; let newC = c;
                              if (e.key === 'ArrowRight') newC = Math.min(gridCols - 1, c + 1);
                              else if (e.key === 'ArrowLeft') newC = Math.max(0, c - 1);
                              else if (e.key === 'ArrowDown') newR = Math.min(gridRows - 1, r + 1);
                              else if (e.key === 'ArrowUp') newR = Math.max(0, r - 1);
                              else if (e.key === 'Backspace' && !e.currentTarget.value) {
                                // optional: delete and move back
                                newC = Math.max(0, c - 1);
                              }

                              if (newR !== r || newC !== c) {
                                const nextInput = document.getElementById(`cell-${newR}-${newC}`);
                                nextInput?.focus();
                              }
                           }}
                           id={`cell-${r}-${c}`}
                           tabIndex={isBlocked ? -1 : 0}
                           autoComplete="off"
                           spellCheck="false"
                         />
                      </div>
                    );
                 }))}
              </div>
           </div>
        </div>
        
      </form>
    </div>
  );
}
