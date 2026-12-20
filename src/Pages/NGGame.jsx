import { useRef, useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import BD from './bd.json';

// --- Изображения ---
// Вариант для Vite (оставьте его, если проект на Vite):
const req = require.context('../img', false, /\.jpg$/);
const getImage = (name) => req(`./${name}`);
// Вариант для Create React App — раскомментируйте эти две строки,
// а две строки выше удалите:
// const req = require.context('./img', false, /\.png$/);
// const getImage = (name) => req(`./${name}`);

// --- Стили (новогодняя тема) ---
const mainWrapperStyle = {
  margin: '20px',
  border: '2px solid #9fe8ff',
  backgroundColor: '#0b2417', // тёмно-зелёный, как ёлочные ветки ночью
  borderRadius: '15px',
  overflow: 'hidden',
  position: 'absolute',
  zIndex: '99',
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

const styleText = {
  color: '#ffffff',
  fontFamily: "'Roboto Mono', monospace",
  fontWeight: '600',
  fontSize: '20px',
  margin: '5px',
  textAlign: 'center',
};

const taskStyle = {
  ...styleText,
  fontSize: '24px',
  margin: '12px 5px 4px',
};

const wordsStyle = {
  border: '2px solid #9fe8ff',
  backgroundColor: '#0b2417',
  color: '#ffffff',
  borderRadius: '7px',
  textAlign: 'center',
  fontFamily: "'Roboto Mono', monospace",
  fontWeight: '600',
  fontSize: '20px',
  width: '30px',
  height: '30px',
  margin: '5px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const wrapperStyle = {
  display: 'flex',
  flexWrap: 'wrap',
  padding: '10px',
  justifyContent: 'center',
};

const NGGame = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // 1. Проверка на бан/ошибку
  useEffect(() => {
    if (localStorage.getItem('check') !== null) {
      navigate('/toError');
    }
  }, [navigate]);

  const progressContainerRef = useRef(null);

  // Парсинг ключа уровня
  const pathParts = location.pathname.split('/').filter(Boolean);
  const key = Number(pathParts[pathParts.length - 1]);

  const currentLevel = useMemo(() => BD.oddGame[key - 1], [key]);

  const [completedLevels, setCompletedLevels] = useState(new Set());
  const [status, setStatus] = useState('Найди лишнюю картинку');
  const [isWin, setIsWin] = useState(false);

  // Загрузка прогресса из localStorage при старте
  useEffect(() => {
    const savedProgress = new Set(
      Object.keys(localStorage).filter((k) => localStorage.getItem(k) === 'true')
    );
    setCompletedLevels(savedProgress);
  }, []);

  // Сброс состояния при смене уровня
  useEffect(() => {
    setStatus('Найди лишнюю картинку');
    setIsWin(false);
  }, [key]);

  // Переход к боссу
  function toBoss() {
    let allCompleted = true;
    for (let i = 1; i <= 30; i++) {
      if (localStorage.getItem(`qNG-${i}`) !== 'true') {
        allCompleted = false;
        break;
      }
    }
    if (allCompleted) {
      navigate('/toBoss');
    } else {
      console.log('Не все уровни пройдены');
    }
  }

  function checkImage(index) {
    if (isWin) return;

    if (index + 1 === currentLevel.odd) {
      // Победа: сохраняем уровень и показываем сообщение
      const currentLevelKey = `qNG-${key}`;
      localStorage.setItem(currentLevelKey, 'true');
      setCompletedLevels((prev) => new Set([...prev, currentLevelKey]));
      setStatus('Верно, следуй дальше!');
      setIsWin(true);
      toBoss();
    } else {
      // Ошибка: сразу на экран ошибки
      localStorage.setItem('check', location.pathname.slice(1));
      navigate('/toError');
    }
  }

  // Прогресс
  const [isProgressVisible, setIsProgressVisible] = useState(false);
  const toggleProgress = () => setIsProgressVisible((prev) => !prev);

  return (
    <div style={mainWrapperStyle}>
      {/* Снежинки на фоне */}
      <div style={snowflakeStyle('8px', '94%', '30px')}>❄</div>
      <div style={snowflakeStyle('70px', '2%', '22px')}>❄</div>
      <div style={snowflakeStyle('150px', '96%', '18px')}>❅</div>
      <div style={snowflakeStyle('230px', '3%', '26px')}>❆</div>
      <div style={snowflakeStyle('320px', '95%', '20px')}>❄</div>

      {/* Кнопка прогресса */}
      <button onClick={toggleProgress} className='buttonProgress'>
        Прогресс
      </button>

      {/* Блок отображения прогресса */}
      {isProgressVisible && (
        <div
          ref={progressContainerRef}
          className='textProgressDisplay'
          style={{ margin: '10px 0', display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }}
        >
          {[...Array(30)].map((_, i) => {
            const levelNum = i + 1;
            const levelKey = `qNG-${levelNum}`;
            const isCompleted = completedLevels.has(levelKey);

            return (
              <div
                key={levelKey}
                className='textProgress'
                style={{
                  ...wordsStyle,
                  backgroundColor: isCompleted ? '#30b830' : '#0b2417',
                  color: isCompleted ? '#000000' : '#ffffff',
                  cursor: isCompleted ? 'default' : 'not-allowed',
                }}
              >
                {levelNum}
              </div>
            );
          })}
        </div>
      )}

      {/* Задание / статус */}
      <div style={taskStyle}>{status}</div>

      {/* Четыре картинки */}
      <div style={wrapperStyle}>
        {currentLevel.images.map((img, idx) => (
          <button
            key={img}
            onClick={() => checkImage(idx)}
            disabled={isWin}
            aria-label={`Картинка ${idx + 1}`}
            style={{
              border: '3px solid #ffffff',
              borderRadius: '12px',
              backgroundColor:
                isWin && idx + 1 === currentLevel.odd ? '#30b830' : '#123a26',
              margin: '8px',
              padding: '6px',
              cursor: isWin ? 'default' : 'pointer',
              transition: 'all 0.3s ease',
            }}
          >
            <img
              src={getImage(img)}
              alt={`Картинка ${idx + 1}`}
              style={{ width: '110px', height: '110px', objectFit: 'cover', display: 'block' }}
            />
          </button>
        ))}
      </div>
    </div>
  );
};

export default NGGame;
