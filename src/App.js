import { Routes, Route } from 'react-router-dom';
import Tetris from "./Pages/Tetris";
import NGGame from "./Pages/NGGame";
import ToError from "./Pages/toError";
import levels from './levels.json';

function App() {
  return (
    <Routes>
      {levels.map((level, index) => (
        <Route
          key={index + 1}
          path={`/${level.hash}/${level.id}`}
          element={<NGGame key={index + 1} />}
        />
      ))}
       <Route path="/toError" element={<ToError key={32} />} />
       <Route path="/Tetris" element={<Tetris/>} />
    </Routes>
  );
}

export default App;
