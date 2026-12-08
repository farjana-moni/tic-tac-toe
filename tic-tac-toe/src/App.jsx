import { useEffect, useState } from "react";
import "./App.css";

const WINNING_LINES = [
  
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function calculateWinner(squares) {
  for (const [a, b, c] of WINNING_LINES) {
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return { winner: squares[a], line: [a, b, c] };
    }
  }
  return null;
}

function getEmptyIndices(squares) {
  return squares
    .map((val, idx) => (val === null ? idx : null))
    .filter((idx) => idx !== null);
}

function getRandomMove(squares) {
  const emptyIndices = getEmptyIndices(squares);
  if (emptyIndices.length === 0) return null;
  const randomIndex = Math.floor(Math.random() * emptyIndices.length);
  return emptyIndices[randomIndex];
}

function getSmartHeuristicMove(squares) {
  const emptyIndices = getEmptyIndices(squares);

  // 1. Bot ('O') wins if possible
  for (const idx of emptyIndices) {
    const copy = squares.slice();
    copy[idx] = "O";
    if (calculateWinner(copy)?.winner === "O") return idx;
  }

  // 2. Block player ('X') from winning next move
  for (const idx of emptyIndices) {
    const copy = squares.slice();
    copy[idx] = "X";
    if (calculateWinner(copy)?.winner === "X") return idx;
  }

  return null;
}

function minimax(squares, isMaximizing, depth) {
  const winInfo = calculateWinner(squares);
  if (winInfo?.winner === "O") return 10 - depth;
  if (winInfo?.winner === "X") return depth - 10;
  if (squares.every((sq) => sq !== null)) return 0;

  const emptyIndices = getEmptyIndices(squares);

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (const idx of emptyIndices) {
      squares[idx] = "O";
      const score = minimax(squares, false, depth + 1);
      squares[idx] = null;
      bestScore = Math.max(bestScore, score);
    }
    return bestScore;
  } else {
    let bestScore = Infinity;
    for (const idx of emptyIndices) {
      squares[idx] = "X";
      const score = minimax(squares, true, depth + 1);
      squares[idx] = null;
      bestScore = Math.min(bestScore, score);
    }
    return bestScore;
  }
}

function getHardMove(squares) {
  const emptyIndices = getEmptyIndices(squares);
  if (emptyIndices.length === 0) return null;

  // First move optimization for snappy response
  if (emptyIndices.length === 9) return 4;

  let bestScore = -Infinity;
  let bestMove = emptyIndices[0];
  const boardCopy = squares.slice();

  for (const idx of emptyIndices) {
    boardCopy[idx] = "O";
    const score = minimax(boardCopy, false, 0);
    boardCopy[idx] = null;

    if (score > bestScore) {
      bestScore = score;
      bestMove = idx;
    }
  }

  return bestMove;
}

function getBotMove(squares, difficulty) {
  if (difficulty === "easy") {
    return getRandomMove(squares);
  }

  if (difficulty === "medium") {
    const smartMove = getSmartHeuristicMove(squares);
    if (smartMove !== null) return smartMove;
    return getRandomMove(squares);
  }

  return getHardMove(squares);
}

export default function App() {
  const [squares, setSquares] = useState(Array(9).fill(null));
  const [xIsNext, setXIsNext] = useState(true);
  const [vsBot, setVsBot] = useState(true);
  const [difficulty, setDifficulty] = useState("medium");

  const winInfo = calculateWinner(squares);
  const winner = winInfo?.winner ?? null;
  const winningLine = winInfo?.line ?? [];
  const isDraw = !winner && squares.every((sq) => sq !== null);
  const isBotTurn = vsBot && !xIsNext && !winner && !isDraw;

  useEffect(() => {
    if (!isBotTurn) return;

    const timer = setTimeout(() => {
      const botIndex = getBotMove(squares, difficulty);
      if (botIndex !== null) {
        const nextSquares = squares.slice();
        nextSquares[botIndex] = "O";
        setSquares(nextSquares);
        setXIsNext(true);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [isBotTurn, squares, difficulty]);

  function handleSquareClick(index) {
    if (squares[index] || winner || isBotTurn) return;

    const nextSquares = squares.slice();
    nextSquares[index] = xIsNext ? "X" : "O";

    setSquares(nextSquares);
    setXIsNext(!xIsNext);
  }

  function handleReset() {
    setSquares(Array(9).fill(null));
    setXIsNext(true);
  }

  function handleModeChange(playWithBot) {
    setVsBot(playWithBot);
    setSquares(Array(9).fill(null));
    setXIsNext(true);
  }

  function handleDifficultyChange(level) {
    setDifficulty(level);
    setSquares(Array(9).fill(null));
    setXIsNext(true);
  }

  let status;
  if (winner) {
    status = vsBot
      ? winner === "X"
        ? "You win! (X)"
        : `Bot wins! (O - ${difficulty.toUpperCase()})`
      : `Winner: ${winner}`;
  } else if (isDraw) {
    status = "Game is a draw!";
  } else if (isBotTurn) {
    status = `Bot is thinking (${difficulty.toUpperCase()})...`;
  } else {
    status = vsBot ? "Your turn: X" : `Next turn: ${xIsNext ? "X" : "O"}`;
  }

  return (
    <main className="game">
      <h1>Tic-Tac-Toe</h1>

      <div className="mode-switch">
        <button
          type="button"
          className={`mode-btn ${vsBot ? "active" : ""}`}
          onClick={() => handleModeChange(true)}
        >
          Vs Bot
        </button>
        <button
          type="button"
          className={`mode-btn ${!vsBot ? "active" : ""}`}
          onClick={() => handleModeChange(false)}
        >
          2 Players
        </button>
      </div>

      {vsBot && (
        <div className="level-switch" aria-label="Difficulty level">
          {["easy", "medium", "hard"].map((level) => (
            <button
              key={level}
              type="button"
              className={`level-btn ${difficulty === level ? "active" : ""}`}
              onClick={() => handleDifficultyChange(level)}
            >
              {level.charAt(0).toUpperCase() + level.slice(1)}
            </button>
          ))}
        </div>
      )}

      <p className="status">{status}</p>

      <div className="board">
        {squares.map((value, index) => {
          const isWinningSquare = winningLine.includes(index);
          const playerClass = value ? value.toLowerCase() : "";
          return (
            <button
              key={index}
              type="button"
              className={`square ${playerClass} ${isWinningSquare ? "win" : ""}`}
              onClick={() => handleSquareClick(index)}
            >
              {value}
            </button>
          );
        })}
      </div>

      <button type="button" className="reset-btn" onClick={handleReset}>
        New Game
      </button>
    </main>
  );
}