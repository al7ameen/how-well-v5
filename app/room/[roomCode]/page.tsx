'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ref, onValue, off, set, update } from 'firebase/database';
import { onAuthStateChanged } from 'firebase/auth';
import { getFirebase } from '../../../lib/firebase/client';
import { setupPresence, cleanupPresence } from '../../../lib/firebase/presence';
import { lockQuestionSelection, lockSubjectAnswers, startGuessingPhase } from '../../../lib/firebase/game';
import { computeSubjectOrder } from '../../../lib/game-logic/subjectRotation';
import { startGame } from '../../../lib/firebase/room';
import { RoomMeta, Player } from '../../../lib/types/room';
import { GameState } from '../../../lib/types/game';
import QuestionSelection from '../../../components/subject/QuestionSelection';
import AnswerForm from '../../../components/subject/AnswerForm';
import GuessingScreen from '../../../components/guessing/GuessingScreen';
import RevealScreen from '../../../components/reveal/RevealScreen';
import ScareOverlay from '../../../components/scare/ScareOverlay';
import RoundResults from '../../../components/results/RoundResults';
import FinalLeaderboard from '../../../components/results/FinalLeaderboard';

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomCode = params.roomCode as string;

  const [roomMeta, setRoomMeta] = useState<RoomMeta | null>(null);
  const [players, setPlayers] = useState<{ [uid: string]: Player }>({});
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [guesses, setGuesses] = useState<{ [questionId: string]: { [uid: string]: any } }>({});
  const [roundResults, setRoundResults] = useState<any>(null);
  const [sessionAwards, setSessionAwards] = useState<any[]>([]);
  const [currentUid, setCurrentUid] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!roomCode || !mounted) return;

    const firebase = getFirebase();
    if (!firebase || !firebase.db || !firebase.auth) return;

    const { db, auth } = firebase;

    // Listen for auth state
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUid(user.uid);
      } else {
        // Not authenticated, redirect to home
        router.push('/');
      }
    });

    // Set up room listeners
    const metaRef = ref(firebase.db, `rooms/${roomCode}/meta`);
    const playersRef = ref(firebase.db, `rooms/${roomCode}/players`);
    const gameRef = ref(firebase.db, `rooms/${roomCode}/game`);
    const guessesRef = ref(firebase.db, `rooms/${roomCode}/guesses`);
    const roundResultsRef = ref(firebase.db, `rooms/${roomCode}/roundResults`);
    const sessionAwardsRef = ref(firebase.db, `rooms/${roomCode}/game/sessionAwards`);

    const handleMetaChange = (snapshot: any) => {
      if (snapshot.exists()) {
        setRoomMeta(snapshot.val());
      } else {
        setError('Room not found');
        setLoading(false);
      }
    };

    const handlePlayersChange = (snapshot: any) => {
      if (snapshot.exists()) {
        setPlayers(snapshot.val());
      }
    };

    const handleGameChange = (snapshot: any) => {
      if (snapshot.exists()) {
        setGameState(snapshot.val());
      }
    };

    const handleGuessesChange = (snapshot: any) => {
      if (snapshot.exists()) {
        setGuesses(snapshot.val());
      }
    };

    const handleRoundResultsChange = (snapshot: any) => {
      if (snapshot.exists()) {
        const results = snapshot.val();
        // The results object contains all rounds, we'll use the current round index from gameState
        // This is handled in the renderContent function
        setRoundResults(results);
      }
    };

    const handleSessionAwardsChange = (snapshot: any) => {
      if (snapshot.exists()) {
        setSessionAwards(snapshot.val());
      }
    };

    onValue(metaRef, handleMetaChange);
    onValue(playersRef, handlePlayersChange);
    onValue(gameRef, handleGameChange);
    onValue(guessesRef, handleGuessesChange);
    onValue(roundResultsRef, handleRoundResultsChange);
    onValue(sessionAwardsRef, handleSessionAwardsChange);

    setLoading(false);

    // Cleanup
    return () => {
      unsubscribeAuth();
      off(metaRef);
      off(playersRef);
      off(gameRef);
      off(guessesRef);
      off(roundResultsRef);
      off(sessionAwardsRef);
      if (currentUid) {
        cleanupPresence(roomCode, currentUid);
      }
    };
  }, [roomCode]);

  // Set up presence when user is authenticated
  useEffect(() => {
    if (currentUid && roomCode) {
      setupPresence(roomCode, currentUid);
    }
  }, [currentUid, roomCode]);

  const handleStartGame = async () => {
    if (!roomCode || !players) return;
    
    const subjectOrder = computeSubjectOrder(players);
    await startGame(roomCode, subjectOrder);
  };

  const handleQuestionsSelected = async (questionIds: string[]) => {
    if (!roomCode) return;
    await lockQuestionSelection(roomCode, questionIds);
  };

  const handleAnswersLocked = async (answers: { [questionId: string]: number }) => {
    if (!roomCode) return;
    await lockSubjectAnswers(roomCode, answers);
    
    // Auto-transition to guessing after a brief delay
    setTimeout(async () => {
      await startGuessingPhase(roomCode);
    }, 1500);
  };

  const handleGuessSubmitted = async (questionId: string, selectedOptionIndex: number) => {
    const firebase = getFirebase();
    if (!firebase || !firebase.db || !currentUid) return;
    
    await set(ref(firebase.db, `rooms/${roomCode}/guesses/${questionId}/${currentUid}`), {
      selectedOptionIndex,
      submittedAt: Date.now(),
    });
    // Note: Reveal triggering is now handled by Cloud Functions
    // This prevents race conditions per spec file 22, scenario 1
  };

  const handleScareComplete = async () => {
    // This would advance to next question or round results
    // For now, just transition back to guessing (placeholder)
    if (!roomCode || !gameState) return;
    
    const firebase = getFirebase();
    if (!firebase || !firebase.db) return;
    
    const nextQuestionIndex = gameState.currentQuestionIndex + 1;
    if (nextQuestionIndex >= 5) {
      await update(ref(firebase.db, `rooms/${roomCode}/game`), { phase: 'round_results' });
    } else {
      await update(ref(firebase.db, `rooms/${roomCode}/game`), {
        phase: 'guessing',
        currentQuestionIndex: nextQuestionIndex,
      });
    }
  };

  const handleNextRound = async () => {
    // Call Cloud Function to advance round
    if (!roomCode) return;
    
    try {
      const firebase = getFirebase();
      if (!firebase || !firebase.db) return;
      
      // For now, use direct update (Cloud Functions need to be deployed)
      await update(ref(firebase.db, `rooms/${roomCode}`), {
        'meta/status': 'finished',
        'game/phase': 'final_leaderboard',
      });
    } catch (error) {
      console.error('Failed to advance round:', error);
    }
  };

  const handleNewRoom = () => {
    router.push('/');
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red mb-4">{error}</p>
        <button
          onClick={() => router.push('/')}
          className="px-6 py-3 rounded"
          style={{ backgroundColor: 'var(--panel)', borderColor: 'var(--line)' }}
        >
          Back to Home
        </button>
      </div>
    );
  }

  if (!roomMeta || !gameState) {
    return <div className="text-center py-12">Loading room data...</div>;
  }

  const isSubject = currentUid === gameState.currentSubjectUid;
  const playerNames = Object.fromEntries(
    Object.entries(players).map(([uid, player]) => [uid, player.name])
  );

  // Render based on game phase
  const renderContent = () => {
    switch (gameState.phase) {
      case 'lobby':
        return (
          <LobbyView 
            roomMeta={roomMeta} 
            players={players} 
            currentUid={currentUid}
            onStartGame={handleStartGame}
          />
        );
      case 'subject_selecting_questions':
        return isSubject ? (
          <QuestionSelection onQuestionsSelected={handleQuestionsSelected} />
        ) : (
          <WaitingView message="Subject is choosing questions..." />
        );
      case 'subject_answering':
        return isSubject ? (
          <AnswerForm 
            questionIds={gameState.roundQuestionIds} 
            onAnswersLocked={handleAnswersLocked} 
          />
        ) : (
          <WaitingView message="Subject is answering..." />
        );
      case 'subject_locked_waiting':
        return <WaitingView message="Subject has locked answers..." />;
      case 'guessing':
        const currentQuestionId = gameState.roundQuestionIds[gameState.currentQuestionIndex];
        const currentGuesses = guesses[currentQuestionId] || {};
        const submittedGuessers = Object.keys(currentGuesses);
        
        return (
          <GuessingScreen 
            gameState={gameState}
            onGuessSubmitted={handleGuessSubmitted}
            isSubject={isSubject}
            submittedGuessers={submittedGuessers}
          />
        );
      case 'revealing':
        const revealQuestionId = gameState.roundQuestionIds[gameState.currentQuestionIndex];
        const revealGuesses = guesses[revealQuestionId] || {};
        
        return (
          <RevealScreen 
            gameState={gameState}
            subjectAnswers={gameState.subjectAnswers}
            guesses={revealGuesses}
            playerNames={playerNames}
          />
        );
      case 'scare':
        return <ScareOverlay onComplete={handleScareComplete} />;
      case 'round_results':
        if (!roundResults) return <div className="text-center py-12">Loading results...</div>;
        
        const currentRoundResult = roundResults[gameState.currentRoundIndex];
        if (!currentRoundResult) return <div className="text-center py-12">Loading results...</div>;
        
        const currentSubject = players[currentRoundResult.subjectUid];
        const nextSubjectUid = gameState.subjectOrder[gameState.currentRoundIndex + 1];
        const nextSubject = nextSubjectUid ? players[nextSubjectUid] : undefined;
        
        return (
          <RoundResults 
            roundResults={currentRoundResult}
            playerNames={playerNames}
            currentSubjectName={currentSubject?.name || 'Unknown'}
            nextSubjectName={nextSubject?.name}
            onNextRound={handleNextRound}
            isFinalRound={!nextSubject}
          />
        );
      case 'final_leaderboard':
        return (
          <FinalLeaderboard 
            players={players}
            sessionAwards={[]} // Would be computed from round results
            gameSessionAwards={sessionAwards}
            onNewRoom={handleNewRoom}
          />
        );
      default:
        return <div className="text-center py-12">Unknown phase</div>;
    }
  };

  return <div className="screen-enter">{renderContent()}</div>;
}

function LobbyView({ roomMeta, players, currentUid, onStartGame }: { roomMeta: RoomMeta; players: { [uid: string]: Player }; currentUid: string | null; onStartGame: () => void }) {
  const playerList = Object.values(players);
  const playerCount = playerList.length;
  const isHost = currentUid === roomMeta.hostUid;

  return (
    <div>
      <h2 className="text-center mb-4">Lobby</h2>
      <div className="bg-panel border border-line p-6 rounded mb-6" style={{ borderColor: 'var(--line)', backgroundColor: 'var(--panel)' }}>
        <p className="label text-center mb-2">Room Code</p>
        <p className="text-center text-4xl font-bold tracking-widest">{roomMeta.roomCode}</p>
      </div>
      
      <p className="text-center mb-4" style={{ color: 'var(--muted)' }}>
        {playerCount} of 8 players
      </p>

      <div className="grid grid-cols-2 gap-3 mb-6">
        {playerList.map((player) => (
          <div
            key={player.name}
            className="bg-panel-2 border border-line p-3 rounded flex items-center justify-between"
            style={{ borderColor: 'var(--line)', backgroundColor: 'var(--panel-2)' }}
          >
            <span className="text-sm">{player.name}</span>
            {player.isHost && <span className="label text-xs">Host</span>}
          </div>
        ))}
      </div>

      {isHost ? (
        playerCount >= 3 ? (
          <button 
            onClick={onStartGame}
            className="w-full min-h-[56px] text-bone font-bold text-lg rounded transition-opacity"
            style={{
              background: 'linear-gradient(to right, var(--red), var(--red-hot))',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '0.9';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '1';
            }}
          >
            Start Game
          </button>
        ) : (
          <button 
            disabled 
            className="w-full min-h-[56px] rounded cursor-not-allowed transition-opacity"
            style={{
              backgroundColor: 'var(--panel)',
              borderColor: 'var(--line)',
              color: 'var(--muted)',
              opacity: 0.5,
            }}
          >
            Need at least 3 players to start
          </button>
        )
      ) : (
        <p className="text-center" style={{ color: 'var(--muted)' }}>Waiting for the host to start...</p>
      )}
    </div>
  );
}

function WaitingView({ message }: { message: string }) {
  return (
    <div className="text-center py-12">
      <p style={{ color: 'var(--muted)' }}>{message}</p>
    </div>
  );
}
