
'use client';

import React, { useState, useEffect } from 'react';
import { useTetris } from '../hooks/useTetris';
import { ROWS, COLS, Piece } from '../constants';

const Block = ({ color, isGhost = false, isMini = false }: { color?: string; isGhost?: boolean; isMini?: boolean }) => {
  const size = isMini ? 20 : 30;
  
  const style: React.CSSProperties = {
    width: `${size}px`,
    height: `${size}px`,
    border: '1px solid rgba(255, 255, 255, 0.05)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2px',
    boxSizing: 'border-box'
  };

  if (!color) return <div style={style} />;
  
  const innerStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    borderRadius: '2px',
    backgroundColor: isGhost ? 'transparent' : color,
    border: isGhost ? `1px solid ${color}` : 'none',
    boxShadow: isGhost ? 'none' : `0 0 10px ${color}`,
    opacity: isGhost ? 0.3 : 1
  };
  
  return (
    <div style={style}>
      <div style={innerStyle} />
    </div>
  );
};

const MiniBoard = ({ piece, title }: { piece: Piece | null; title: string }) => {
  const displayShape = Array.from({ length: 4 }, () => Array(4).fill(0));
  if (piece) {
    piece.shape.forEach((row, y) => {
      row.forEach((cell, x) => {
        if (cell) displayShape[y][x] = 1;
      });
    });
  }

  return (
    <div className="preview-box">
      <span className="stat-label">{title}</span>
      <div className="mini-grid">
        {displayShape.map((row, y) => (
          row.map((cell, x) => (
            <div key={`${y}-${x}`}>
              <Block 
                color={cell !== 0 && piece ? piece.color : undefined} 
                isMini={true} 
              />
            </div>
          ))
        ))}
      </div>
    </div>
  );
};

export default function TetrisGame() {
  const [mounted, setMounted] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [tempName, setTempName] = useState('');
  const hasSavedRecord = React.useRef(false);
  
  const {
    grid,
    currentPiece,
    position,
    nextPieces,
    score,
    level,
    lines,
    highScore,
    time,
    isGameOver,
    isWin,
    isPaused,
    leaderboard,
    ghostPosition,
    startGame,
    saveWinRecord,
    sendToGoogleSheet,
    exitGame,
    togglePause,
  } = useTetris();

  useEffect(() => {
    if (isWin && playerName && !hasSavedRecord.current) {
      saveWinRecord(playerName);
      sendToGoogleSheet(playerName, time);
      hasSavedRecord.current = true;
    }
  }, [isWin, playerName, saveWinRecord, sendToGoogleSheet, time]);

  const handleStart = () => {
    hasSavedRecord.current = false;
    startGame();
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <div className="w-[800px] h-[600px] bg-black/20 rounded-2xl animate-pulse" />;

  const renderGrid = () => {
    const displayGrid = grid.map(row => [...row]);

    if (currentPiece && ghostPosition) {
      currentPiece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
          if (value !== 0) {
            const gridY = ghostPosition.y + y;
            const gridX = ghostPosition.x + x;
            if (gridY >= 0 && gridY < ROWS && gridX >= 0 && gridX < COLS) {
               if (displayGrid[gridY][gridX] === 0) displayGrid[gridY][gridX] = 'GHOST';
            }
          }
        });
      });
    }

    if (currentPiece) {
      currentPiece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
          if (value !== 0) {
            const gridY = position.y + y;
            const gridX = position.x + x;
            if (gridY >= 0 && gridY < ROWS && gridX >= 0 && gridX < COLS) {
              displayGrid[gridY][gridX] = currentPiece.color;
            }
          }
        });
      });
    }

    return displayGrid.map((row, y) => (
      <div key={y} className="flex">
        {row.map((cell, x) => (
          <Block 
            key={`${y}-${x}`} 
            color={cell === 'GHOST' ? currentPiece?.color : (cell === 0 ? undefined : cell as string)} 
            isGhost={cell === 'GHOST'}
          />
        ))}
      </div>
    ));
  };

  return (
    <div className="game-container fade-in">
      <div className="sidebar">
        <div className="glass p-4 w-full">
          <div className="flex flex-col gap-4">
            <div><p className="stat-label">Pilot</p><p className="stat-value text-purple-400 truncate">{playerName || '---'}</p></div>
            <div><p className="stat-label">High Score</p><p className="stat-value text-yellow-400">{highScore.toLocaleString()}</p></div>
            <div><p className="stat-label">Score</p><p className="stat-value">{score.toLocaleString()}</p></div>
            <div><p className="stat-label">Level</p><p className="stat-value">{level}</p></div>
            <div><p className="stat-label">Lines</p><p className="stat-value">{lines} / 3</p></div>
            <div><p className="stat-label">Time</p><p className="stat-value text-blue-400">{time}</p></div>
          </div>
        </div>
      </div>

      <div className="board-container shadow-2xl">
        {renderGrid()}
        
        {/* Entry Screen Overlay */}
        {!playerName && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/95 backdrop-blur-xl z-50">
            <div className="text-center p-10 glass w-[340px] border-purple-500/30">
              <h1 className="text-5xl font-extrabold mb-8 title-glow tracking-tighter">NEON<br/><span className="text-purple-500">TETRIS</span></h1>
              <div className="flex flex-col gap-4">
                <input 
                  type="text" 
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  placeholder="ENTER NAME..."
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder:text-white/20 focus:outline-none focus:border-purple-500/50 transition-all font-mono"
                  onKeyDown={(e) => e.key === 'Enter' && tempName.trim() && setPlayerName(tempName.trim())}
                />
                <button 
                  disabled={!tempName.trim()}
                  onClick={() => setPlayerName(tempName.trim())} 
                  className="btn-primary w-full text-lg py-4 disabled:opacity-50"
                >
                  ENTER SYSTEM
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Start Mission Overlay */}
        {playerName && !currentPiece && !isGameOver && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-10">
            <div className="text-center p-8 glass">
               <h1 className="text-4xl font-bold mb-2 title-glow">WELCOME</h1>
               <p className="text-purple-400 mb-6 font-mono">{playerName}</p>
               <button onClick={handleStart} className="btn-primary w-full text-lg">START MISSION</button>
            </div>
          </div>
        )}

        {isPaused && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-40">
            <div className="text-center p-8 glass">
              <h2 className="text-3xl font-bold mb-4">PAUSED</h2>
              <button onClick={togglePause} className="btn-primary w-full">RESUME</button>
            </div>
          </div>
        )}

        {isGameOver && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-md z-50">
            <div className={`text-center p-8 glass border-t-4 ${isWin ? 'border-green-500' : 'border-red-500'}`}>
              <h2 className={`text-3xl font-extrabold mb-2 ${isWin ? 'text-green-500' : 'text-red-500'}`}>
                {isWin ? 'GAME CLEAR' : 'GAME OVER'}
              </h2>
              <div className="mb-6">
                <p className="text-xl opacity-80 mb-2">{isWin ? 'Mission Accomplished!' : 'System Failure'}</p>
                <p className="text-sm text-dim">Lines: {lines} | Time: {time}</p>
              </div>

              {leaderboard.length > 0 && (
                <div className="mb-6 p-4 bg-white/5 rounded-xl border border-white/10">
                  <p className="stat-label mb-3 text-yellow-400 font-bold text-xs text-center">★ TOP 3 SPEEDRUN ★</p>
                  <div className="flex flex-col gap-2">
                    {leaderboard.map((record, i) => (
                      <div key={i} className="flex justify-between items-center text-xs">
                        <span className="text-dim">{i + 1}. {record.name}</span>
                        <span className="font-mono text-white">{record.formattedTime}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <button onClick={handleStart} className="btn-primary w-full">PLAY AGAIN</button>
              <button onClick={() => { exitGame(); setPlayerName(''); }} className="block w-full mt-4 text-xs text-dim">EXIT TO MENU</button>
            </div>
          </div>
        )}
      </div>

      <div className="sidebar">
        <div className="glass p-4 w-full">
          <p className="stat-label mb-4 text-center">NEXT</p>
          <div className="flex justify-center"><MiniBoard piece={nextPieces[0] || null} title="" /></div>
        </div>

        <div className="glass p-4 w-full">
          <p className="stat-label mb-4 text-center">CONTROLS</p>
          <div className="flex flex-col gap-2">
            <button onClick={togglePause} className="w-full py-2 rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-400 font-bold text-xs hover:bg-blue-600/30 transition-all">{isPaused ? 'RESUME' : 'PAUSE'}</button>
            <button onClick={() => { exitGame(); setPlayerName(''); }} className="w-full py-2 rounded-lg bg-orange-600/20 border border-orange-500/30 text-orange-400 font-bold text-xs hover:bg-orange-600/30 transition-all">RESTART</button>
            <button onClick={() => { exitGame(); setPlayerName(''); }} className="w-full py-2 rounded-lg bg-red-600/20 border border-red-500/30 text-red-400 font-bold text-xs hover:bg-red-600/30 transition-all">EXIT</button>
          </div>
        </div>

      </div>
    </div>
  );
}
