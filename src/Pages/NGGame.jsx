import React, { useState, useEffect, useRef, useCallback, useMemo, useLayoutEffect } from 'react';

const COLS = 10;
const ROWS = 20;
const STORAGE_KEY = 'tetris-state-v1';
const TOTAL_LEVELS = 30;

const SHAPES = {
  I: [
    [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    [[0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0]],
    [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    [[0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0]],
  ],
  O: [
    [[1, 1], [1, 1]],
    [[1, 1], [1, 1]],
    [[1, 1], [1, 1]],
    [[1, 1], [1, 1]],
  ],
  T: [
    [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
    [[0, 1, 0], [0, 1, 1], [0, 1, 0]],
    [[0, 0, 0], [1, 1, 1], [0, 1, 0]],
    [[0, 1, 0], [1, 1, 0], [0, 1, 0]],
  ],
  S: [
    [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
    [[0, 1, 0], [0, 1, 1], [0, 0, 1]],
    [[0, 0, 0], [0, 1, 1], [1, 1, 0]],
    [[1, 0, 0], [1, 1, 0], [0, 1, 0]],
  ],
  Z: [
    [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
    [[0, 0, 1], [0, 1, 1], [0, 1, 0]],
    [[0, 0, 0], [1, 1, 0], [0, 1, 1]],
    [[0, 1, 0], [1, 1, 0], [1, 0, 0]],
  ],
  J: [
    [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
    [[0, 1, 1], [0, 1, 0], [0, 1, 0]],
    [[0, 0, 0], [1, 1, 1], [0, 0, 1]],
    [[0, 1, 0], [0, 1, 0], [1, 1, 0]],
  ],
  L: [
    [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
    [[0, 1, 0], [0, 1, 0], [0, 1, 1]],
    [[0, 0, 0], [1, 1, 1], [1, 0, 0]],
    [[1, 1, 0], [0, 1, 0], [0, 1, 0]],
  ],
};

const COLORS = {
  I: '#00e5ff', O: '#ffd600', T: '#aa00ff',
  S: '#00e676', Z: '#ff1744', J: '#2962ff', L: '#ff9100',
};

const MAX_LEVEL = 7;

const randomType = () => Object.keys(SHAPES)[Math.floor(Math.random() * 7)];

const createBoard = () =>
  Array.from({ length: ROWS }, () => Array(COLS).fill(null));

function randomPiece() {
  const type = randomType();
  return {
    type,
    shape: SHAPES[type][0],
    rotation: 0,
    x: Math.floor((COLS - SHAPES[type][0][0].length) / 2),
    y: 0,
  };
}

const collides = (board, piece, dx = 0, dy = 0, rotation = piece.rotation) => {
  const matrix = SHAPES[piece.type][rotation];
  for (let row = 0; row < matrix.length; row++) {
    for (let col = 0; col < matrix[row].length; col++) {
      if (!matrix[row][col]) continue;
      const nx = piece.x + col + dx;
      const ny = piece.y + row + dy;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
};

const loadState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    const ok =
      s &&
      Array.isArray(s.board) &&
      s.board.length === ROWS &&
      s.board.every((r) => Array.isArray(r) && r.length === COLS) &&
      s.piece &&
      SHAPES[s.piece.type] &&
      ['playing', 'lost', 'won'].includes(s.status);
    return ok ? s : null;
  } catch {
    return null;
  }
};

const saveState = (snapshot) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // приватный режим / переполнение — просто играем без сохранения
  }
};

// Проверка прогресса квеста: все уровни qNG-1…qNG-30 должны быть 'true'
const checkQuestComplete = () => {
  for (let i = 1; i <= TOTAL_LEVELS; i++) {
    if (localStorage.getItem(`qNG-${i}`) !== 'true') return false;
  }
  return true;
};

// --- Стили (новогодняя тема, как в NGGame) ---
const mainBgStyle = {
  position: 'fixed',
  inset: 0,
  backgroundColor: '#0b2417',
  fontFamily: "'Roboto Mono', monospace",
  textAlign: 'center',
  userSelect: 'none',
  display: 'flex',
  flexDirection: 'column',
  padding: 8,
  boxSizing: 'border-box',
  overflow: 'hidden',
  gap: 6,
};

const snowflakeStyle = (top, left, size) => ({
  position: 'absolute',
  top,
  left,
  fontSize: size,
  color: '#dff5ff',
  opacity: 0.18,
  pointerEvents: 'none',
  userSelect: 'none',
});

const titleStyle = {
  letterSpacing: 4,
  margin: 0,
  flexShrink: 0,
  fontSize: 'clamp(18px, 4vh, 28px)',
  color: '#9fe8ff',
  textShadow: '2px 2px 4px rgba(159, 232, 255, 0.3)',
};

const boardBorderStyle = {
  border: '2px solid #9fe8ff',
  borderRadius: 15,
  background: '#06170e',
  padding: 4,
  boxSizing: 'content-box',
};

const cellStyle = (v) => ({
  background: v ? COLORS[v] : '#0d2a1b',
  border: v ? '2px solid rgba(255,255,255,0.25)' : '1px solid #143a26',
  borderRadius: 2,
  boxSizing: 'border-box',
});

const btnStyle = {
  flex: 1,
  padding: '14px 0',
  fontSize: 20,
  fontFamily: "'Roboto Mono', monospace",
  fontWeight: '600',
  borderRadius: 10,
  border: '2px solid #9fe8ff',
  background: '#123a26',
  color: '#fff',
  cursor: 'pointer',
  touchAction: 'manipulation',
  userSelect: 'none',
  flexShrink: 0,
  transition: 'all 0.2s ease',
};

const smallBtn = {
  padding: '8px 16px',
  fontSize: 14,
  cursor: 'pointer',
  fontFamily: "'Roboto Mono', monospace",
  fontWeight: '600',
  background: '#123a26',
  color: '#dff5ff',
  border: '2px solid #9fe8ff',
  borderRadius: 10,
};

const overlayStyle = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'rgba(2, 20, 12, 0.85)',
  borderRadius: 13,
  gap: 12,
  padding: 12,
  textAlign: 'center',
  color: '#ffffff',
};

const statsStyle = {
  margin: 0,
  fontSize: 'clamp(12px, 2vh, 16px)',
  flexShrink: 0,
  color: '#dff5ff',
};

const lockedWrapperStyle = {
  height: '100%',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
};

const lockedCardStyle = {
  border: '2px solid #9fe8ff',
  backgroundColor: '#0b2417',
  borderRadius: 15,
  padding: 20,
  color: '#ffffff',
  fontFamily: "'Roboto Mono', monospace",
  fontWeight: '600',
  fontSize: 20,
  textAlign: 'center',
  maxWidth: 400,
};

export default function Tetris() {
  // Проверка прогресса квеста на входе (как в ToBoss).
  // Синхронно в инициализаторе — без вспышки «загрузки» перед проверкой.
  const [isReady] = useState(() => checkQuestComplete());

  const saved = useMemo(loadState, []);

  const [board, setBoard] = useState(() => (saved ? saved.board : createBoard()));
  const [piece, setPiece] = useState(() =>
    saved ? { ...randomPiece(), ...saved.piece, shape: SHAPES[saved.piece.type][0] } : randomPiece()
  );
  const [score, setScore] = useState(() => (saved ? saved.score : 0));
  const [lines, setLines] = useState(() => (saved ? saved.lines : 0));
  const [level, setLevel] = useState(() => (saved ? saved.level : 1));
  const [status, setStatus] = useState(() => (saved ? saved.status : 'playing'));
  const [paused, setPaused] = useState(false);

  const isOver = status !== 'playing';

  useEffect(() => {
    saveState({ board, piece, score, lines, level, status });
  }, [board, piece, score, lines, level, status]);

  // ---------- Размер клетки: измеряем реальное место под поле ----------
  const boardAreaRef = useRef(null);
  const [cell, setCell] = useState(24);

  useLayoutEffect(() => {
    const el = boardAreaRef.current;
    if (!el) return;
    const compute = () => {
      // отступы на рамку поля и небольшой запас
      const size = Math.floor(Math.min((el.clientWidth - 24) / COLS, (el.clientHeight - 24) / ROWS));
      setCell(Math.max(12, Math.min(size, 34)));
    };
    compute();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(compute);
      ro.observe(el);
      return () => ro.disconnect();
    }
    // запасной вариант для старых браузеров
    window.addEventListener('resize', compute);
    window.addEventListener('orientationchange', compute);
    return () => {
      window.removeEventListener('resize', compute);
      window.removeEventListener('orientationchange', compute);
    };
  }, []);

  const tick = useCallback(() => {
    setPiece((prev) => {
      if (!collides(board, prev, 0, 1)) {
        return { ...prev, y: prev.y + 1 };
      }

      const matrix = SHAPES[prev.type][prev.rotation];
      const newBoard = board.map((row) => [...row]);
      matrix.forEach((row, r) =>
        row.forEach((cellV, c) => {
          if (!cellV) return;
          const ny = prev.y + r;
          if (ny >= 0) newBoard[ny][prev.x + c] = prev.type;
        })
      );

      const kept = newBoard.filter((row) => row.some((cellV) => !cellV));
      const cleared = ROWS - kept.length;
      if (cleared > 0) {
        const empty = Array.from({ length: cleared }, () => Array(COLS).fill(null));
        setBoard([...empty, ...kept]);
        setLines((l) => l + cleared);
        setScore((s) => s + [0, 100, 300, 500, 800][cleared] * level);
        setLevel((lv) => Math.floor((lines + cleared) / 10) + 1);
      } else {
        setBoard(newBoard);
      }

      const next = randomPiece();
      if (collides(newBoard, next)) {
        setStatus('lost');
        return prev;
      }
      return next;
    });
  }, [board, lines, level]);

  useEffect(() => {
    if (level > MAX_LEVEL) setStatus('won');
  }, [level]);

  const tickRef = useRef(tick);
  useEffect(() => { tickRef.current = tick; });

  useEffect(() => {
    if (isOver || paused || !isReady) return;
    const speed = Math.max(120, 900 - (level - 1) * 80);
    const timer = setInterval(() => tickRef.current(), speed);
    return () => clearInterval(timer);
  }, [isOver, paused, level, isReady]);

  const move = useCallback((dx) => {
    setPiece((p) => (!isOver && !collides(board, p, dx, 0) ? { ...p, x: p.x + dx } : p));
  }, [board, isOver]);

  const rotate = useCallback(() => {
    setPiece((p) => {
      if (isOver) return p;
      const next = (p.rotation + 1) % 4;
      for (const kick of [0, -1, 1, -2, 2]) {
        if (!collides(board, p, kick, 0, next)) {
          return { ...p, rotation: next, x: p.x + kick };
        }
      }
      return p;
    });
  }, [board, isOver]);

  const hardDrop = useCallback(() => {
    setPiece((p) => {
      if (isOver) return p;
      let dist = 0;
      while (!collides(board, p, 0, dist + 1)) dist++;
      return { ...p, y: p.y + dist };
    });
  }, [board, isOver]);

  const softDrop = useCallback(() => {
    setPiece((p) => (!isOver && !collides(board, p, 0, 1) ? { ...p, y: p.y + 1 } : p));
  }, [board, isOver]);

  useEffect(() => {
    if (!isReady) return;
    const onKey = (e) => {
      if (isOver) return;
      switch (e.key) {
        case 'ArrowLeft': move(-1); break;
        case 'ArrowRight': move(1); break;
        case 'ArrowDown': softDrop(); break;
        case 'ArrowUp': rotate(); break;
        case ' ': hardDrop(); break;
        case 'p': setPaused((v) => !v); break;
        default: return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move, rotate, hardDrop, softDrop, isOver, isReady]);

  const restart = () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    setBoard(createBoard());
    setPiece(randomPiece());
    setScore(0);
    setLines(0);
    setLevel(1);
    setStatus('playing');
    setPaused(false);
  };

  const view = board.map((row) => [...row]);
  if (!isOver) {
    SHAPES[piece.type][piece.rotation].forEach((row, r) =>
      row.forEach((cellV, c) => {
        const ny = piece.y + r;
        const nx = piece.x + c;
        if (cellV && ny >= 0 && ny < ROWS && nx >= 0 && nx < COLS) {
          view[ny][nx] = piece.type;
        }
      })
    );
  }

  const snowflakes = (
    <>
      <div style={snowflakeStyle('8px', '94%', '30px')}>❄</div>
      <div style={snowflakeStyle('70px', '2%', '22px')}>❄</div>
      <div style={snowflakeStyle('150px', '96%', '18px')}>❅</div>
      <div style={snowflakeStyle('230px', '3%', '26px')}>❆</div>
      <div style={snowflakeStyle('320px', '95%', '20px')}>❄</div>
      <div style={snowflakeStyle('420px', '4%', '18px')}>❅</div>
    </>
  );

  // Прогресс неполный — игру не показываем
  if (!isReady) {
    return (
      <div style={{ ...mainBgStyle, overflow: 'auto' }}>
        {snowflakes}
        <div style={lockedWrapperStyle}>
          <div style={lockedCardStyle}>
            <div style={{ fontSize: '40px', marginBottom: 12 }}>❄</div>
            <p style={{ margin: 0 }}>
              Прогресс неполный.
              <br />
              Пройдите уровни квеста заново.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={mainBgStyle}>
      {snowflakes}

      <h1 style={titleStyle}>ТЕТРИС</h1>

      {/* Зона поля: flex: 1 забирает всё свободное место, поле вписывается в него по факту */}
      <div
        ref={boardAreaRef}
        style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >
        <div style={{ position: 'relative' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${COLS}, ${cell}px)`,
              gridTemplateRows: `repeat(${ROWS}, ${cell}px)`,
              gap: 1,
              ...boardBorderStyle,
            }}
          >
            {view.map((row, y) =>
              row.map((v, x) => (
                <div key={`${x}-${y}`} style={{ width: cell, height: cell, ...cellStyle(v) }} />
              ))
            )}
          </div>

          {status === 'lost' && (
            <div style={overlayStyle}>
              <h2 style={{ margin: 0, color: '#ff1744' }}>Вы проиграли</h2>
              <p style={{ margin: 0 }}>Очки: {score}</p>
              <button onClick={restart} style={smallBtn}>Играть снова</button>
            </div>
          )}
          {status === 'won' && (
            <div style={overlayStyle}>
              <h2 style={{ margin: 0, color: '#30b830' }}>Вот секретный код: 2367132</h2>
              <p style={{ margin: 0 }}>Вы прошли все {MAX_LEVEL} уровней. Очки: {score}</p>
              <button onClick={restart} style={smallBtn}>Играть снова</button>
            </div>
          )}
          {paused && !isOver && (
            <div style={overlayStyle}>
              <h2 style={{ margin: 0 }}>Пауза</h2>
              <button onClick={() => setPaused(false)} style={smallBtn}>Продолжить</button>
            </div>
          )}
        </div>
      </div>

      <p style={statsStyle}>
        Очки: <b>{score}</b> · Линии: <b>{lines}</b> · Уровень: <b>{Math.min(level, MAX_LEVEL)}</b>/{MAX_LEVEL}
      </p>

      {!isOver && (
        <div style={{ flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: 8, maxWidth: 420, margin: '0 auto' }}>
            <button onClick={() => move(-1)} style={btnStyle}>←</button>
            <button onClick={rotate} style={btnStyle}>⟳</button>
            <button onClick={() => move(1)} style={btnStyle}>→</button>
          </div>
          <div style={{ display: 'flex', gap: 8, maxWidth: 420, margin: '6px auto 0' }}>
            <button onClick={softDrop} style={btnStyle}>↓</button>
            <button onClick={hardDrop} style={{ ...btnStyle, flex: 2 }}>Сброс ⤓</button>
          </div>
          <div style={{ marginTop: 6 }}>
            <button onClick={() => setPaused((v) => !v)} style={smallBtn}>
              {paused ? '▶ Продолжить' : '⏸ Пауза'}
            </button>
          </div>
        </div>
      )}

      {!isOver && (
        <p style={{ color: '#8fb8a8', fontSize: 11, margin: '4px 0 0', flexShrink: 0 }}>
          ПК: ← → двигать · ↑ поворот · ↓ ускорить · Пробел сброс · P пауза
        </p>
      )}
    </div>
  );
}
