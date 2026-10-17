// Gamification animated display components.
// The framer-free provider/context lives in GamificationContext.tsx so Framer Motion stays out of the app shell.
import React from 'react';
import { motion } from 'framer-motion';
import { Trophy, Flame, Star } from 'lucide-react';
import type { Achievement, UserStats } from '../../types/gamification';

// Achievement Card Component
interface AchievementCardProps {
  achievement: Achievement;
  className?: string;
}

export const AchievementCard: React.FC<AchievementCardProps> = ({
  achievement,
  className = ''
}) => {
  const progressPercentage = (achievement.progress / achievement.maxProgress) * 100;

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className={`
        relative p-4 rounded-lg border-2 transition-all duration-300
        ${achievement.isUnlocked 
          ? 'border-yellow-400 bg-yellow-50 dark:bg-yellow-900/20' 
          : 'border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800'
        }
        ${className}
      `}
    >
      <div className="flex items-start space-x-3">
        <div className={`
          p-2 rounded-lg
          ${achievement.isUnlocked 
            ? 'bg-yellow-400 text-white' 
            : 'bg-gray-300 dark:bg-gray-600 text-gray-500'
          }
        `}>
          {achievement.icon}
        </div>
        
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <h3 className={`font-semibold ${
              achievement.isUnlocked 
                ? 'text-gray-900 dark:text-gray-100' 
                : 'text-gray-600 dark:text-gray-400'
            }`}>
              {achievement.title}
            </h3>
            <span className={`
              text-xs px-2 py-1 rounded-full font-medium
              ${achievement.rarity === 'legendary' 
                ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
                : achievement.rarity === 'epic'
                ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
                : achievement.rarity === 'rare'
                ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
              }
            `}>
              {achievement.rarity}
            </span>
          </div>
          
          <p className={`text-sm mb-2 ${
            achievement.isUnlocked 
              ? 'text-gray-700 dark:text-gray-300' 
              : 'text-gray-600 dark:text-gray-400'
          }`}>
            {achievement.description}
          </p>
          
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-gray-600 dark:text-gray-400">Progress</span>
              <span className="text-gray-700 dark:text-gray-300">
                {achievement.progress}/{achievement.maxProgress}
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <motion.div
                className={`
                  h-2 rounded-full
                  ${achievement.isUnlocked 
                    ? 'bg-yellow-400' 
                    : 'bg-blue-500'
                  }
                `}
                initial={{ width: 0 }}
                animate={{ width: `${progressPercentage}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
          
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-gray-600 dark:text-gray-400">
              {achievement.points} points
            </span>
            {achievement.isUnlocked && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="text-green-500"
              >
                <Trophy className="w-4 h-4" />
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// User Level Display
interface UserLevelDisplayProps {
  userStats: UserStats;
  className?: string;
}

export const UserLevelDisplay: React.FC<UserLevelDisplayProps> = ({
  userStats,
  className = ''
}) => {
  const progressPercentage = ((userStats.points % 100) / 100) * 100;

  return (
    <div className={`flex items-center space-x-3 ${className}`}>
      <div className="text-center">
        <div className="text-2xl font-bold text-primary-600 dark:text-primary-400">
          {userStats.level}
        </div>
        <div className="text-xs text-gray-600 dark:text-gray-400">Level</div>
      </div>
      
      <div className="flex-1">
        <div className="flex justify-between text-sm mb-1">
          <span className="text-gray-700 dark:text-gray-300">
            {userStats.points} XP
          </span>
          <span className="text-gray-600 dark:text-gray-400">
            {userStats.nextLevelPoints} XP
          </span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <motion.div
            className="bg-primary-500 h-2 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progressPercentage}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>
    </div>
  );
};

// Streak Display
interface StreakDisplayProps {
  streak: number;
  className?: string;
}

export const StreakDisplay: React.FC<StreakDisplayProps> = ({
  streak,
  className = ''
}) => {
  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <motion.div
        animate={{ rotate: [0, 10, -10, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <Flame className="w-5 h-5 text-orange-500" />
      </motion.div>
      <span className="text-lg font-semibold text-gray-900 dark:text-gray-100">
        {streak}
      </span>
      <span className="text-sm text-gray-600 dark:text-gray-400">
        day streak
      </span>
    </div>
  );
};

// Points Display
interface PointsDisplayProps {
  points: number;
  className?: string;
}

export const PointsDisplay: React.FC<PointsDisplayProps> = ({
  points,
  className = ''
}) => {
  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <Star className="w-5 h-5 text-yellow-500" />
      <span className="text-lg font-semibold text-gray-900 dark:text-gray-100">
        {points.toLocaleString()}
      </span>
      <span className="text-sm text-gray-600 dark:text-gray-400">
        points
      </span>
    </div>
  );
};
