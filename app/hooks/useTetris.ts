
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { ROWS, COLS, TETROMINOS, Piece, PieceType, INITIAL_LEVEL, INITIAL_SCORE, LINES_PER_LEVEL } from '../constants';

const createEmptyGrid = () => Array.from({ length: ROWS }, () => Array(COLS).fill(0));

const getRandomPiece = (): Piece => {
  const keys = Object.keys(TETROMINOS) as PieceType[];
  const type = keys[Math.floor(Math.random() * keys.length)];
  return TETROMINOS[type];
};

export const useTetris = () => {
  const [grid, setGrid] = useState<(string | 0)[][]>(createEmptyGrid());
  const [currentPiece, setCurrentPiece] = useState<Piece | null>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [nextPieces, setNextPieces] = useState<Piece[]>([]);
  const [holdPiece, setHoldPiece] = useState<Piece | null>(null);
  const [canHold, setCanHold] = useState(true);
  const [score, setScore] = useState(INITIAL_SCORE);
  const [level, setLevel] = useState(INITIAL_LEVEL);
  const [lines, setLines] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [time, setTime] = useState(0);
  const [leaderboard, setLeaderboard] = useState<{name: string, time: number, formattedTime: string}[]>([]);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isWin, setIsWin] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(true);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const gameTimeRef = useRef<NodeJS.Timeout | null>(null);

  // Line count exit logic
  useEffect(() => {
    if (lines >= 3) {
      setIsWin(true);
      setIsGameOver(true);
    }
  }, [lines]);

  const fetchLeaderboard = useCallback(async () => {
    setIsLoadingLeaderboard(true);
    try {
      const response = await fetch('/api/leaderboard');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Server error fetching leaderboard:', errorData);
        throw new Error(errorData.error || 'Network response was not ok');
      }
      const data = await response.json();
      if (Array.isArray(data)) {
        setLeaderboard(data);
        localStorage.setItem('tetris-leaderboard', JSON.stringify(data));
      }
    } catch (error) {
      console.error("Failed to fetch leaderboard", error);
      const savedLeaderboard = localStorage.getItem('tetris-leaderboard');
      if (savedLeaderboard) setLeaderboard(JSON.parse(savedLeaderboard));
    } finally {
      setIsLoadingLeaderboard(false);
    }
  }, []);

  // Load high score and leaderboard
  useEffect(() => {
    const savedScore = localStorage.getItem('tetris-high-score');
    if (savedScore) setHighScore(parseInt(savedScore, 10));

    // 앱 시작 시 구글 시트에서 랭킹 불러오기
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  const saveWinRecord = useCallback((name: string) => {
    // 로컬 저장은 백업용으로만 유지하고, 실제 데이터는 구글 시트 전송 후 fetch로 갱신합니다.
    const newRecord = { name, time, formattedTime: formatTime(time) };
    setLeaderboard(prev => {
      const newLeaderboard = [...prev, newRecord]
        .sort((a, b) => a.time - b.time)
        .slice(0, 3);
      localStorage.setItem('tetris-leaderboard', JSON.stringify(newLeaderboard));
      return newLeaderboard;
    });
  }, [time]);

  // Save high score
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('tetris-high-score', score.toString());
    }
  }, [score, highScore]);

  // Reset/Start game
  const startGame = useCallback(() => {
    setGrid(createEmptyGrid());
    const firstPiece = getRandomPiece();
    const queue = [getRandomPiece(), getRandomPiece(), getRandomPiece()];
    setCurrentPiece(firstPiece);
    setNextPieces(queue);
    setPosition({ x: Math.floor(COLS / 2) - Math.floor(firstPiece.shape[0].length / 2), y: 0 });
    setHoldPiece(null);
    setCanHold(true);
    setScore(INITIAL_SCORE);
    setLevel(INITIAL_LEVEL);
    setLines(0);
    setIsGameOver(false);
    setIsWin(false);
    setIsPaused(false);
    setTime(0);

    if (timerRef.current) clearInterval(timerRef.current);
    if (gameTimeRef.current) clearInterval(gameTimeRef.current);
  }, []);

  const exitGame = useCallback(() => {
    setCurrentPiece(null);
    setGrid(createEmptyGrid());
    setNextPieces([]);
    setHoldPiece(null);
    setIsGameOver(false);
    setIsWin(false);
    setIsPaused(false);
    setTime(0);
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const checkCollision = useCallback(
    (piece: Piece, pos: { x: number; y: number }, testGrid: (string | 0)[][] = grid) => {
      for (let y = 0; y < piece.shape.length; y++) {
        for (let x = 0; x < piece.shape[y].length; x++) {
          if (piece.shape[y][x] !== 0) {
            const newX = pos.x + x;
            const newY = pos.y + y;
            if (
              newX < 0 ||
              newX >= COLS ||
              newY >= ROWS ||
              (newY >= 0 && testGrid[newY][newX] !== 0)
            ) {
              return true;
            }
          }
        }
      }
      return false;
    },
    [grid]
  );

  const rotate = useCallback(() => {
    if (!currentPiece || isPaused || isGameOver) return;
    const rotatedShape = currentPiece.shape[0].map((_, index) =>
      currentPiece.shape.map((col) => col[index]).reverse()
    );
    const newPiece = { ...currentPiece, shape: rotatedShape };
    let offset = 0;
    if (checkCollision(newPiece, { x: position.x, y: position.y })) {
      offset = position.x > COLS / 2 ? -1 : 1;
      if (checkCollision(newPiece, { x: position.x + offset, y: position.y })) return;
    }
    setCurrentPiece(newPiece);
    setPosition(prev => ({ ...prev, x: prev.x + offset }));
  }, [currentPiece, position, checkCollision, isPaused, isGameOver]);

  const move = useCallback(
    (dir: { x: number; y: number }) => {
      if (!currentPiece || isPaused || isGameOver) return false;
      const newPos = { x: position.x + dir.x, y: position.y + dir.y };
      if (!checkCollision(currentPiece, newPos)) {
        setPosition(newPos);
        return true;
      }
      return false;
    },
    [currentPiece, position, checkCollision, isPaused, isGameOver]
  );

  const lockPiece = useCallback(() => {
    if (!currentPiece) return;
    const newGrid = grid.map(row => [...row]);
    currentPiece.shape.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value !== 0) {
          const gridY = position.y + y;
          const gridX = position.x + x;
          if (gridY >= 0) newGrid[gridY][gridX] = currentPiece.color;
        }
      });
    });

    let clearedLines = 0;
    const finalGrid = newGrid.filter(row => {
      const isFull = row.every(cell => cell !== 0);
      if (isFull) clearedLines++;
      return !isFull;
    });
    while (finalGrid.length < ROWS) finalGrid.unshift(Array(COLS).fill(0));

    if (clearedLines > 0) {
      const lineScores = [0, 100, 300, 500, 800];
      setScore(prev => prev + (lineScores[clearedLines] || 800) * level);
      setLines(prev => prev + clearedLines);
    }

    setGrid(finalGrid);
    const nextPiece = nextPieces[0];
    const newNextPieces = [...nextPieces.slice(1), getRandomPiece()];
    const startPos = { x: Math.floor(COLS / 2) - Math.floor(nextPiece.shape[0].length / 2), y: 0 };
    
    if (checkCollision(nextPiece, startPos, finalGrid)) {
      setIsGameOver(true);
    } else {
      setCurrentPiece(nextPiece);
      setNextPieces(newNextPieces);
      setPosition(startPos);
      setCanHold(true);
    }
  }, [currentPiece, grid, position, nextPieces, checkCollision, level]);

  const drop = useCallback(() => {
    if (!move({ x: 0, y: 1 })) lockPiece();
  }, [move, lockPiece]);

  const hardDrop = useCallback(() => {
    if (!currentPiece || isPaused || isGameOver) return;
    let newY = position.y;
    while (!checkCollision(currentPiece, { x: position.x, y: newY + 1 })) newY++;
    setPosition({ x: position.x, y: newY });
    
    const newGrid = grid.map(row => [...row]);
    currentPiece.shape.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value !== 0) {
          const gridY = newY + y;
          const gridX = position.x + x;
          if (gridY >= 0) newGrid[gridY][gridX] = currentPiece.color;
        }
      });
    });

    let clearedLines = 0;
    const finalGrid = newGrid.filter(row => {
      const isFull = row.every(cell => cell !== 0);
      if (isFull) clearedLines++;
      return !isFull;
    });
    while (finalGrid.length < ROWS) finalGrid.unshift(Array(COLS).fill(0));

    if (clearedLines > 0) {
      const lineScores = [0, 100, 300, 500, 800];
      setScore(prev => prev + (lineScores[clearedLines] || 800) * level);
      setLines(prev => prev + clearedLines);
    }

    setGrid(finalGrid);
    const nextPiece = nextPieces[0];
    const newNextPieces = [...nextPieces.slice(1), getRandomPiece()];
    const startPos = { x: Math.floor(COLS / 2) - Math.floor(nextPiece.shape[0].length / 2), y: 0 };
    if (checkCollision(nextPiece, startPos, finalGrid)) setIsGameOver(true);
    else {
      setCurrentPiece(nextPiece);
      setNextPieces(newNextPieces);
      setPosition(startPos);
      setCanHold(true);
    }
  }, [currentPiece, grid, position, nextPieces, checkCollision, level, isPaused, isGameOver]);

  const hold = useCallback(() => {
    if (!currentPiece || !canHold || isPaused || isGameOver) return;
    if (!holdPiece) {
      setHoldPiece(currentPiece);
      const nextPiece = nextPieces[0];
      const newNextPieces = [...nextPieces.slice(1), getRandomPiece()];
      setCurrentPiece(nextPiece);
      setNextPieces(newNextPieces);
      setPosition({ x: Math.floor(COLS / 2) - Math.floor(nextPiece.shape[0].length / 2), y: 0 });
    } else {
      const prevHold = holdPiece;
      setHoldPiece(currentPiece);
      setCurrentPiece(prevHold);
      setPosition({ x: Math.floor(COLS / 2) - Math.floor(prevHold.shape[0].length / 2), y: 0 });
    }
    setCanHold(false);
  }, [currentPiece, holdPiece, canHold, nextPieces, isPaused, isGameOver]);

  const togglePause = useCallback(() => {
    setIsPaused(prev => !prev);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getGhostPosition = useCallback(() => {
    if (!currentPiece) return null;
    let ghostY = position.y;
    while (!checkCollision(currentPiece, { x: position.x, y: ghostY + 1 })) ghostY++;
    return { x: position.x, y: ghostY };
  }, [currentPiece, position, checkCollision]);

  const dropRef = useRef(drop);
  useEffect(() => {
    dropRef.current = drop;
  }, [drop]);

  useEffect(() => {
    if (isPaused || isGameOver || !currentPiece) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    const dropTime = Math.max(100, 800 - (level - 1) * 100);
    timerRef.current = setInterval(() => dropRef.current(), dropTime);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [level, isPaused, isGameOver, !!currentPiece]);

  // Game timer logic
  useEffect(() => {
    if (isPaused || isGameOver || !currentPiece) {
      if (gameTimeRef.current) {
        clearInterval(gameTimeRef.current);
        gameTimeRef.current = null;
      }
      return;
    }
    
    gameTimeRef.current = setInterval(() => {
      setTime(t => t + 1);
    }, 1000);

    return () => {
      if (gameTimeRef.current) {
        clearInterval(gameTimeRef.current);
        gameTimeRef.current = null;
      }
    };
  }, [isPaused, isGameOver, !!currentPiece]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isGameOver) return;
      switch (e.key.toLowerCase()) {
        case 'arrowleft': case 'a': move({ x: -1, y: 0 }); break;
        case 'arrowright': case 'd': move({ x: 1, y: 0 }); break;
        case 'arrowdown': case 's': move({ x: 0, y: 1 }); break;
        case 'arrowup': case 'w': rotate(); break;
        case ' ': e.preventDefault(); hardDrop(); break;
        case 'c': hold(); break;
        case 'p': case 'escape': togglePause(); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [move, rotate, hardDrop, hold, togglePause, isGameOver]);

  return {
    grid,
    currentPiece,
    position,
    nextPieces,
    holdPiece,
    score,
    level,
    lines,
    highScore,
    time: formatTime(time),
    isGameOver,
    isWin,
    isPaused,
    leaderboard,
    isLoadingLeaderboard,
    ghostPosition: getGhostPosition(),
    startGame,
    saveWinRecord,
    sendToGoogleSheet: useCallback(async (name: string, finishtime: string) => {
      const SCRIPT_URL = process.env.NEXT_PUBLIC_APPS_SCRIPT_URL; 
      if (!SCRIPT_URL) return;
      try {
        const timestamp = new Date().toLocaleString();
        // 랭킹 등록
        await fetch(`${SCRIPT_URL}?name=${encodeURIComponent(name)}&finishtime=${encodeURIComponent(finishtime)}&timestamp=${encodeURIComponent(timestamp)}`, { mode: 'no-cors' });
        
        // 등록 후 잠시 뒤에 최신 랭킹 다시 불러오기
        setTimeout(() => {
          fetchLeaderboard();
        }, 1500);
      } catch (error) {
        console.error("Failed to send data to Google Sheets", error);
      }
    }, [fetchLeaderboard]),
    exitGame,
    togglePause,
  };
};
