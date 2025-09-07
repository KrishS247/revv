import { useState, useEffect } from 'react';
import { Trophy, Calendar, ShoppingBag, Info } from 'lucide-react';

interface ReputationTooltipProps {
  score: number;
  children: React.ReactNode;
  userId?: string;
}

interface ReputationBreakdown {
  eventsHosted: number;
  eventsAttended: number;
  marketplaceSales: number;
  marketplacePurchases: number;
  total: number;
}

interface ReputationBreakdownAPI {
  event_hosted: number;
  event_attended: number;
  marketplace_sale: number;
  marketplace_purchase: number;
}

export default function ReputationTooltip({ score, children, userId }: ReputationTooltipProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const [breakdown, setBreakdown] = useState<ReputationBreakdown>({
    eventsHosted: 0,
    eventsAttended: 0,
    marketplaceSales: 0,
    marketplacePurchases: 0,
    total: score
  });

  useEffect(() => {
    if (userId && showTooltip) {
      // Fetch reputation breakdown from API
      fetch(`/api/reputation/breakdown/${userId}`)
        .then(res => res.json())
        .then((data: ReputationBreakdownAPI) => {
          setBreakdown({
            eventsHosted: data.event_hosted || 0,
            eventsAttended: data.event_attended || 0,
            marketplaceSales: data.marketplace_sale || 0,
            marketplacePurchases: data.marketplace_purchase || 0,
            total: score
          });
        })
        .catch(() => {
          // Fallback to proportional breakdown
          setBreakdown({
            eventsHosted: Math.floor(score * 0.4),
            eventsAttended: Math.floor(score * 0.3),
            marketplaceSales: Math.floor(score * 0.2),
            marketplacePurchases: Math.floor(score * 0.1),
            total: score
          });
        });
    }
  }, [userId, showTooltip, score]);

  const reputationSources = [
    {
      icon: Calendar,
      label: 'Events Hosted',
      points: breakdown.eventsHosted,
      description: '+10 REP per event',
      color: 'text-purple-400'
    },
    {
      icon: Calendar,
      label: 'Events Attended',
      points: breakdown.eventsAttended,
      description: '+5 REP per event',
      color: 'text-blue-400'
    },
    {
      icon: ShoppingBag,
      label: 'Marketplace Sales',
      points: breakdown.marketplaceSales,
      description: '+15 REP per sale',
      color: 'text-green-400'
    },
    {
      icon: ShoppingBag,
      label: 'Purchases',
      points: breakdown.marketplacePurchases,
      description: '+3 REP per purchase',
      color: 'text-orange-400'
    }
  ];

  return (
    <div className="relative inline-block">
      <div
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        className="cursor-help"
      >
        {children}
      </div>
      
      {showTooltip && (
        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 z-50">
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 w-72 shadow-2xl">
            <div className="flex items-center space-x-2 mb-3">
              <Trophy className="w-5 h-5 text-yellow-400" />
              <span className="text-white font-semibold">Reputation Breakdown</span>
              <Info className="w-4 h-4 text-gray-400" />
            </div>
            
            <div className="space-y-3">
              {reputationSources.map((source, index) => {
                const Icon = source.icon;
                return (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Icon className={`w-4 h-4 ${source.color}`} />
                      <span className="text-gray-300 text-sm">{source.label}</span>
                    </div>
                    <div className="text-right">
                      <div className="text-white font-semibold text-sm">{source.points}</div>
                      <div className="text-gray-400 text-xs">{source.description}</div>
                    </div>
                  </div>
                );
              })}
              
              <div className="border-t border-gray-700 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-white font-semibold">Total Reputation</span>
                  <span className="text-yellow-400 font-bold">{breakdown.total} REP</span>
                </div>
              </div>
            </div>
            
            <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <p className="text-blue-300 text-xs">
                <strong>Reputation</strong> measures trustworthiness through real community engagement.
                Social interactions (likes, comments) don't affect REP scores.
              </p>
            </div>
          </div>
          
          {/* Tooltip arrow */}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2">
            <div className="border-l-8 border-r-8 border-t-8 border-l-transparent border-r-transparent border-t-gray-700"></div>
          </div>
        </div>
      )}
    </div>
  );
}
