import { Trophy, Shield, Star, Award } from 'lucide-react';

interface ReputationBadgeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  interactive?: boolean;
}

export default function ReputationBadge({ 
  score = 0, 
  size = 'md', 
  showLabel = true,
  interactive = false 
}: ReputationBadgeProps) {
  
  const getReputationLevel = (score: number) => {
    if (score >= 1000) return { level: 'Elite', color: 'from-yellow-400 to-orange-500', icon: Award };
    if (score >= 500) return { level: 'Expert', color: 'from-purple-400 to-pink-500', icon: Star };
    if (score >= 250) return { level: 'Trusted', color: 'from-blue-400 to-cyan-500', icon: Shield };
    if (score >= 100) return { level: 'Reliable', color: 'from-green-400 to-emerald-500', icon: Trophy };
    return { level: 'New', color: 'from-gray-400 to-gray-500', icon: Trophy };
  };

  const reputation = getReputationLevel(score);
  const Icon = reputation.icon;

  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base'
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  return (
    <div 
      className={`inline-flex items-center space-x-2 bg-gradient-to-r ${reputation.color} ${sizeClasses[size]} rounded-full font-semibold text-white ${
        interactive ? 'hover:scale-105 transition-transform cursor-pointer' : ''
      }`}
      title={`Reputation Score: ${score} (${reputation.level})`}
    >
      <Icon className={iconSizes[size]} />
      <span>{score} REP</span>
      {showLabel && size !== 'sm' && (
        <span className="hidden sm:inline text-white/90">• {reputation.level}</span>
      )}
    </div>
  );
}

export function ReputationProgress({ score }: { score: number }) {
  const levels = [
    { threshold: 0, name: 'New', color: 'bg-gray-500' },
    { threshold: 100, name: 'Reliable', color: 'bg-green-500' },
    { threshold: 250, name: 'Trusted', color: 'bg-blue-500' },
    { threshold: 500, name: 'Expert', color: 'bg-purple-500' },
    { threshold: 1000, name: 'Elite', color: 'bg-yellow-500' }
  ];

  const currentLevel = levels.reverse().find(level => score >= level.threshold) || levels[0];
  const nextLevel = levels.find(level => level.threshold > score);
  
  let progress = 100;
  let progressToNext = 0;
  
  if (nextLevel) {
    const currentThreshold = currentLevel.threshold;
    const nextThreshold = nextLevel.threshold;
    const progressInLevel = score - currentThreshold;
    const levelRange = nextThreshold - currentThreshold;
    progress = (progressInLevel / levelRange) * 100;
    progressToNext = nextThreshold - score;
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-300 font-medium">{currentLevel.name}</span>
        {nextLevel && (
          <span className="text-gray-400">
            {progressToNext} REP to {nextLevel.name}
          </span>
        )}
      </div>
      
      {nextLevel && (
        <div className="w-full bg-gray-700 rounded-full h-2">
          <div 
            className={`h-2 rounded-full transition-all ${currentLevel.color}`}
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
      )}
    </div>
  );
}
