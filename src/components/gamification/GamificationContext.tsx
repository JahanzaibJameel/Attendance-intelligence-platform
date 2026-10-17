// Gamification state: framer-free provider + context.
// Animated display components live in GamificationProvider.tsx (lazy-loaded with feature routes).
import React, { createContext, useState, useEffect, useCallback } from 'react';
import { Trophy, Star, Target, Zap, Award, Medal, Flame, TrendingUp } from 'lucide-react';
import type { Achievement, UserStats, LeaderboardEntry, GamificationContextType } from '../../types/gamification';

const GamificationContext = createContext<GamificationContextType | undefined>(undefined);

export { GamificationContext };

interface GamificationProviderProps {
  children: React.ReactNode;
  userId: string;
}

export const GamificationProvider: React.FC<GamificationProviderProps> = ({
  children,
  userId
}) => {
  const [userStats, setUserStats] = useState<UserStats>({
    level: 1,
    points: 0,
    streak: 0,
    totalAttendance: 0,
    perfectAttendance: 0,
    achievementsUnlocked: 0,
    nextLevelPoints: 100
  });

  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [leaderboard] = useState<LeaderboardEntry[]>([]);

  // Initialize achievements
  useEffect(() => {
    const initialAchievements: Achievement[] = [
      {
        id: 'first_attendance',
        title: 'First Day',
        description: 'Mark your first attendance',
        icon: <Star className="w-6 h-6" />,
        category: 'attendance',
        rarity: 'common',
        points: 10,
        progress: 0,
        maxProgress: 1,
        isUnlocked: false
      },
      {
        id: 'week_streak',
        title: 'Week Warrior',
        description: 'Maintain a 7-day attendance streak',
        icon: <Flame className="w-6 h-6" />,
        category: 'streak',
        rarity: 'rare',
        points: 50,
        progress: 0,
        maxProgress: 7,
        isUnlocked: false
      },
      {
        id: 'perfect_month',
        title: 'Perfect Month',
        description: 'Achieve perfect attendance for a month',
        icon: <Trophy className="w-6 h-6" />,
        category: 'attendance',
        rarity: 'epic',
        points: 100,
        progress: 0,
        maxProgress: 30,
        isUnlocked: false
      },
      {
        id: 'early_bird',
        title: 'Early Bird',
        description: 'Mark attendance before 9 AM for 10 days',
        icon: <Target className="w-6 h-6" />,
        category: 'performance',
        rarity: 'rare',
        points: 75,
        progress: 0,
        maxProgress: 10,
        isUnlocked: false
      },
      {
        id: 'speed_demon',
        title: 'Speed Demon',
        description: 'Complete all tasks within 5 minutes for a week',
        icon: <Zap className="w-6 h-6" />,
        category: 'performance',
        rarity: 'legendary',
        points: 200,
        progress: 0,
        maxProgress: 35,
        isUnlocked: false
      },
      {
        id: 'helping_hand',
        title: 'Helping Hand',
        description: 'Help 5 classmates with their assignments',
        icon: <Award className="w-6 h-6" />,
        category: 'special',
        rarity: 'rare',
        points: 60,
        progress: 0,
        maxProgress: 5,
        isUnlocked: false
      },
      {
        id: 'master_attendant',
        title: 'Master Attendant',
        description: 'Achieve 95% attendance rate for a semester',
        icon: <Medal className="w-6 h-6" />,
        category: 'attendance',
        rarity: 'epic',
        points: 150,
        progress: 0,
        maxProgress: 95,
        isUnlocked: false
      },
      {
        id: 'rising_star',
        title: 'Rising Star',
        description: 'Improve performance by 20% in a month',
        icon: <TrendingUp className="w-6 h-6" />,
        category: 'performance',
        rarity: 'rare',
        points: 80,
        progress: 0,
        maxProgress: 20,
        isUnlocked: false
      }
    ];

    setTimeout(() => setAchievements(initialAchievements), 0);
  }, []);

  // Load user stats from localStorage
  useEffect(() => {
    try {
      const savedStats = localStorage.getItem(`gamification_${userId}`);
      if (savedStats) {
        setTimeout(() => setUserStats(JSON.parse(savedStats)), 0);
      }
    } catch (error) {
      console.error('Failed to load gamification data:', error);
    }
  }, [userId]);

  // Save user stats to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(`gamification_${userId}`, JSON.stringify(userStats));
    } catch (error) {
      console.error('Failed to save gamification data:', error);
    }
  }, [userStats, userId]);

  // Update stats
  const updateStats = useCallback((newStats: Partial<UserStats>) => {
    setUserStats(prev => ({ ...prev, ...newStats }));
  }, []);

  // Unlock achievement
  const unlockAchievement = useCallback((achievementId: string) => {
    setAchievements(prev => 
      prev.map(achievement => 
        achievement.id === achievementId 
          ? { ...achievement, isUnlocked: true, progress: achievement.maxProgress }
          : achievement
      )
    );
  }, []);

  // Add points
  const addPoints = useCallback((points: number) => {
    setUserStats(prev => {
      const newPoints = prev.points + points;
      const newLevel = Math.floor(newPoints / 100) + 1;
      return {
        ...prev,
        points: newPoints,
        level: newLevel,
        nextLevelPoints: newLevel * 100
      };
    });
  }, []);

  // Increment streak
  const incrementStreak = useCallback(() => {
    setUserStats(prev => ({ ...prev, streak: prev.streak + 1 }));
  }, []);

  // Reset streak
  const resetStreak = useCallback(() => {
    setUserStats(prev => ({ ...prev, streak: 0 }));
  }, []);

  const value: GamificationContextType = {
    userStats,
    achievements,
    leaderboard,
    updateStats,
    unlockAchievement,
    addPoints,
    incrementStreak,
    resetStreak
  };

  return (
    <GamificationContext.Provider value={value}>
      {children}
    </GamificationContext.Provider>
  );
};
