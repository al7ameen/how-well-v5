'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signInAnonymously } from 'firebase/auth';
import { getFirebase } from '../lib/firebase/client';
import { createRoom, joinRoom } from '../lib/firebase/room';

export default function Welcome() {
  const router = useRouter();
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="text-center py-12">Loading...</div>;
  }

  const handleCreateRoom = async () => {
    if (!name.trim()) {
      setError('Please enter your name');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const firebase = getFirebase();
      if (!firebase || !firebase.auth) throw new Error('Firebase not initialized');
      
      // Sign in anonymously
      const userCredential = await signInAnonymously(firebase.auth);
      const uid = userCredential.user.uid;

      // Create room
      const newRoomCode = await createRoom(name.trim(), uid);
      router.push(`/room/${newRoomCode}`);
    } catch (err: any) {
      setError(err.message || 'Failed to create room');
      setLoading(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!name.trim()) {
      setError('Please enter your name');
      return;
    }
    if (!roomCode.trim()) {
      setError('Please enter a room code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const firebase = getFirebase();
      if (!firebase || !firebase.auth) throw new Error('Firebase not initialized');
      
      // Sign in anonymously
      const userCredential = await signInAnonymously(firebase.auth);
      const uid = userCredential.user.uid;

      // Join room
      await joinRoom(roomCode.trim().toUpperCase(), name.trim(), uid);
      router.push(`/room/${roomCode.trim().toUpperCase()}`);
    } catch (err: any) {
      setError(err.message || 'Failed to join room');
      setLoading(false);
    }
  };

  return (
    <div className="screen-enter">
      <h1 className="text-center mb-8">
        How Well Do You Know Me?
      </h1>
      
      <p className="text-center text-muted mb-12" style={{ fontSize: '18px' }}>
        Your friend's emotional face becomes the monster
      </p>

      <div className="flex gap-4 mb-8">
        <button
          className={`flex-1 py-3 px-4 border-2 transition-all ${
            mode === 'create'
              ? 'border-acid bg-acid text-bone'
              : 'border-line text-muted hover:border-muted'
          }`}
          onClick={() => {
            setMode('create');
            setError('');
          }}
          style={{
            borderColor: mode === 'create' ? 'var(--acid)' : 'var(--line)',
            backgroundColor: mode === 'create' ? 'var(--acid)' : 'transparent',
            color: mode === 'create' ? 'var(--bone)' : 'var(--muted)',
          }}
          onMouseEnter={(e) => {
            if (mode !== 'create') {
              e.currentTarget.style.borderColor = 'var(--muted)';
            }
          }}
          onMouseLeave={(e) => {
            if (mode !== 'create') {
              e.currentTarget.style.borderColor = 'var(--line)';
            }
          }}
        >
          Create Room
        </button>
        <button
          className={`flex-1 py-3 px-4 border-2 transition-all ${
            mode === 'join'
              ? 'border-acid bg-acid text-bone'
              : 'border-line text-muted hover:border-muted'
          }`}
          onClick={() => {
            setMode('join');
            setError('');
          }}
          style={{
            borderColor: mode === 'join' ? 'var(--acid)' : 'var(--line)',
            backgroundColor: mode === 'join' ? 'var(--acid)' : 'transparent',
            color: mode === 'join' ? 'var(--bone)' : 'var(--muted)',
          }}
          onMouseEnter={(e) => {
            if (mode !== 'join') {
              e.currentTarget.style.borderColor = 'var(--muted)';
            }
          }}
          onMouseLeave={(e) => {
            if (mode !== 'join') {
              e.currentTarget.style.borderColor = 'var(--line)';
            }
          }}
        >
          Join Room
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <label className="label block mb-2">Your Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={20}
            className="w-full bg-panel border border-line p-4 text-bone rounded focus:outline-none focus:border-red"
            placeholder="Enter your name"
          />
        </div>

        {mode === 'join' && (
          <div>
            <label className="label block mb-2">Room Code</label>
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              maxLength={4}
              className="w-full bg-panel border border-line p-4 text-bone rounded focus:outline-none focus:border-red uppercase text-center text-2xl tracking-widest"
              placeholder="ABCD"
            />
          </div>
        )}

        {error && (
          <p className="text-red text-sm">{error}</p>
        )}

        <button
          onClick={mode === 'create' ? handleCreateRoom : handleJoinRoom}
          disabled={loading}
          className="w-full min-h-[56px] text-bone font-bold text-lg rounded transition-opacity"
          style={{
            background: 'linear-gradient(to right, var(--red), var(--red-hot))',
            opacity: loading ? 0.5 : 1,
          }}
          onMouseEnter={(e) => {
            if (!loading) {
              e.currentTarget.style.opacity = '0.9';
            }
          }}
          onMouseLeave={(e) => {
            if (!loading) {
              e.currentTarget.style.opacity = '1';
            }
          }}
        >
          {loading ? 'Loading...' : mode === 'create' ? 'Create Room' : 'Join Room'}
        </button>
      </div>
    </div>
  );
}
