import {
  computeSubjectOrder,
  getNextSubjectUid,
  getSubjectUidForRound,
  allPlayersHaveBeenSubject,
  getFirstUnplayedSubject,
} from '../subjectRotation';
import { Player } from '../../types/room';

describe('Subject Rotation Logic', () => {
  const mockPlayers: { [uid: string]: Player } = {
    uid1: {
      name: 'Alice',
      joinedAt: 1000,
      isHost: true,
      hasBeenSubject: false,
      connectionState: 'online',
      totalScore: 0,
    },
    uid2: {
      name: 'Bob',
      joinedAt: 2000,
      isHost: false,
      hasBeenSubject: false,
      connectionState: 'online',
      totalScore: 0,
    },
    uid3: {
      name: 'Charlie',
      joinedAt: 3000,
      isHost: false,
      hasBeenSubject: false,
      connectionState: 'online',
      totalScore: 0,
    },
  };

  describe('computeSubjectOrder', () => {
    it('orders players by join time', () => {
      const order = computeSubjectOrder(mockPlayers);
      expect(order).toEqual(['uid1', 'uid2', 'uid3']);
    });

    it('handles minimum 3 players', () => {
      const order = computeSubjectOrder(mockPlayers);
      expect(order.length).toBe(3);
    });

    it('handles maximum 8 players', () => {
      const eightPlayers: { [uid: string]: Player } = {};
      for (let i = 1; i <= 8; i++) {
        eightPlayers[`uid${i}`] = {
          name: `Player${i}`,
          joinedAt: i * 1000,
          isHost: false,
          hasBeenSubject: false,
          connectionState: 'online',
          totalScore: 0,
        };
      }
      const order = computeSubjectOrder(eightPlayers);
      expect(order.length).toBe(8);
    });
  });

  describe('getNextSubjectUid', () => {
    it('returns next subject uid', () => {
      const subjectOrder = ['uid1', 'uid2', 'uid3'];
      expect(getNextSubjectUid(subjectOrder, 0)).toBe('uid2');
      expect(getNextSubjectUid(subjectOrder, 1)).toBe('uid3');
    });

    it('returns undefined when all players have been subject', () => {
      const subjectOrder = ['uid1', 'uid2', 'uid3'];
      expect(getNextSubjectUid(subjectOrder, 2)).toBeUndefined();
    });
  });

  describe('getSubjectUidForRound', () => {
    it('returns correct subject for round index', () => {
      const subjectOrder = ['uid1', 'uid2', 'uid3'];
      expect(getSubjectUidForRound(subjectOrder, 0)).toBe('uid1');
      expect(getSubjectUidForRound(subjectOrder, 1)).toBe('uid2');
      expect(getSubjectUidForRound(subjectOrder, 2)).toBe('uid3');
    });
  });

  describe('allPlayersHaveBeenSubject', () => {
    it('returns false when some players have not been subject', () => {
      const players = {
        uid1: { ...mockPlayers.uid1, hasBeenSubject: true },
        uid2: { ...mockPlayers.uid2, hasBeenSubject: false },
        uid3: { ...mockPlayers.uid3, hasBeenSubject: false },
      };
      expect(allPlayersHaveBeenSubject(players)).toBe(false);
    });

    it('returns true when all players have been subject', () => {
      const players = {
        uid1: { ...mockPlayers.uid1, hasBeenSubject: true },
        uid2: { ...mockPlayers.uid2, hasBeenSubject: true },
        uid3: { ...mockPlayers.uid3, hasBeenSubject: true },
      };
      expect(allPlayersHaveBeenSubject(players)).toBe(true);
    });
  });

  describe('getFirstUnplayedSubject', () => {
    it('returns first player who has not been subject', () => {
      const players = {
        uid1: { ...mockPlayers.uid1, hasBeenSubject: true },
        uid2: { ...mockPlayers.uid2, hasBeenSubject: false },
        uid3: { ...mockPlayers.uid3, hasBeenSubject: false },
      };
      expect(getFirstUnplayedSubject(players)).toBe('uid2');
    });

    it('returns undefined when all have been subject', () => {
      const players = {
        uid1: { ...mockPlayers.uid1, hasBeenSubject: true },
        uid2: { ...mockPlayers.uid2, hasBeenSubject: true },
        uid3: { ...mockPlayers.uid3, hasBeenSubject: true },
      };
      expect(getFirstUnplayedSubject(players)).toBeUndefined();
    });
  });
});
