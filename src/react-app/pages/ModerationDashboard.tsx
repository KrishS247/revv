import { useAuth } from '@getmocha/users-service/react';
import { useNavigate } from 'react-router';
import { useEffect, useState } from 'react';
import { Shield, Flag, Users, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import Layout from '@/react-app/components/Layout';
import { useApi, apiPost } from '@/react-app/hooks/useApi';
import { getModerationSeverity, getModerationColor } from '@/shared/moderation';

interface FlaggedContent {
  flag_id: number;
  content_type: string;
  content_id: number;
  flag_type: string;
  flag_reason: string;
  confidence_score: number;
  flagged_at: string;
  content: string;
  content_user_id: string;
  content_username: string;
}

interface PendingReport {
  report_id: number;
  content_type: string;
  content_id: number;
  report_reason: string;
  report_details: string;
  reported_at: string;
  report_count: number;
  reporter_username: string;
  content: string;
  content_user_id: string;
  content_username: string;
}

interface ModerationStats {
  pendingReports: number;
  activeFlags: number;
  suspendedUsers: number;
  actionsToday: number;
}

export default function ModerationDashboard() {
  const { user, isPending } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'flagged' | 'reports'>('flagged');
  const [selectedAction, setSelectedAction] = useState<{ [key: string]: string }>({});
  const [actionReason, setActionReason] = useState<{ [key: string]: string }>({});

  const { data: stats, loading: statsLoading, refetch: refetchStats } = useApi<ModerationStats>('/api/moderation/stats');
  const { data: queueData, loading: queueLoading, refetch: refetchQueue } = useApi<{
    flaggedContent: FlaggedContent[];
    pendingReports: PendingReport[];
  }>('/api/moderation/queue');

  useEffect(() => {
    if (!isPending && !user) {
      navigate('/');
    }
  }, [user, isPending, navigate]);

  if (isPending) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin">
          <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full"></div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const handleAction = async (contentType: string, contentId: number, actionType: string) => {
    const key = `${contentType}-${contentId}`;
    const reason = actionReason[key] || 'Moderation action taken';

    try {
      await apiPost('/api/moderation/action', {
        content_type: contentType,
        content_id: contentId,
        action_type: actionType,
        reason,
        duration: actionType === 'suspend_user' ? 24 : undefined // 24 hour suspension
      });

      refetchQueue();
      refetchStats();

      // Clear form state
      setSelectedAction(prev => {
        const newState = { ...prev };
        delete newState[key];
        return newState;
      });
      setActionReason(prev => {
        const newState = { ...prev };
        delete newState[key];
        return newState;
      });
    } catch (error) {
      console.error('Failed to take moderation action:', error);
      alert('Failed to take action. Please try again.');
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'hide': return 'bg-yellow-600 hover:bg-yellow-700';
      case 'delete': return 'bg-red-600 hover:bg-red-700';
      case 'warn_user': return 'bg-orange-600 hover:bg-orange-700';
      case 'suspend_user': return 'bg-red-600 hover:bg-red-700';
      case 'no_action': return 'bg-green-600 hover:bg-green-700';
      default: return 'bg-gray-600 hover:bg-gray-700';
    }
  };

  const flaggedContent = queueData?.flaggedContent || [];
  const pendingReports = queueData?.pendingReports || [];

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center">
              <Shield className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Moderation Dashboard</h1>
              <p className="text-gray-400">Keep the Revv community safe and trustworthy</p>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        {statsLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-gray-800 rounded-xl h-24 animate-pulse"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                  <Flag className="w-5 h-5 text-yellow-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">{stats?.pendingReports || 0}</div>
                  <div className="text-gray-400 text-sm">Pending Reports</div>
                </div>
              </div>
            </div>

            <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-red-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">{stats?.activeFlags || 0}</div>
                  <div className="text-gray-400 text-sm">Active Flags</div>
                </div>
              </div>
            </div>

            <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">{stats?.suspendedUsers || 0}</div>
                  <div className="text-gray-400 text-sm">Suspended Users</div>
                </div>
              </div>
            </div>

            <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">{stats?.actionsToday || 0}</div>
                  <div className="text-gray-400 text-sm">Actions Today</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden mb-6">
          <div className="flex border-b border-gray-700">
            <button
              onClick={() => setActiveTab('flagged')}
              className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
                activeTab === 'flagged'
                  ? 'bg-red-500/10 text-red-400 border-b-2 border-red-400'
                  : 'text-gray-400 hover:text-gray-300'
              }`}
            >
              <div className="flex items-center justify-center space-x-2">
                <AlertTriangle className="w-4 h-4" />
                <span>Flagged Content ({flaggedContent.length})</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('reports')}
              className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
                activeTab === 'reports'
                  ? 'bg-yellow-500/10 text-yellow-400 border-b-2 border-yellow-400'
                  : 'text-gray-400 hover:text-gray-300'
              }`}
            >
              <div className="flex items-center justify-center space-x-2">
                <Flag className="w-4 h-4" />
                <span>User Reports ({pendingReports.length})</span>
              </div>
            </button>
          </div>

          <div className="p-6">
            {queueLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="bg-gray-700 rounded-lg p-4 animate-pulse">
                    <div className="h-4 bg-gray-600 rounded mb-2"></div>
                    <div className="h-4 bg-gray-600 rounded w-2/3"></div>
                  </div>
                ))}
              </div>
            ) : activeTab === 'flagged' ? (
              <div className="space-y-4">
                {flaggedContent.length > 0 ? (
                  flaggedContent.map((item) => {
                    const key = `${item.content_type}-${item.content_id}`;
                    const severity = getModerationSeverity(item.flag_type.split('_'));
                    
                    return (
                      <div key={item.flag_id} className="bg-gray-700 rounded-lg p-4 border border-gray-600">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <span className={`px-2 py-1 rounded text-xs font-medium ${getModerationColor(severity)} bg-current bg-opacity-20`}>
                                {item.flag_type.replace('auto_', '').toUpperCase()}
                              </span>
                              <span className="text-gray-400 text-sm">
                                {item.content_type.charAt(0).toUpperCase() + item.content_type.slice(1)}
                              </span>
                              <span className="text-gray-400 text-sm">
                                Confidence: {Math.round(item.confidence_score * 100)}%
                              </span>
                              <span className="text-gray-500 text-xs">
                                {new Date(item.flagged_at).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-gray-300 text-sm mb-2">
                              <strong>User:</strong> @{item.content_username || 'Unknown'}
                            </p>
                            <p className="text-gray-300 text-sm mb-2">
                              <strong>Reason:</strong> {item.flag_reason}
                            </p>
                            <div className="bg-gray-800 rounded p-3 mb-3">
                              <p className="text-gray-300 text-sm">"{item.content}"</p>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3">
                          <select
                            value={selectedAction[key] || ''}
                            onChange={(e) => setSelectedAction(prev => ({ ...prev, [key]: e.target.value }))}
                            className="bg-gray-600 border border-gray-500 rounded px-3 py-1 text-white text-sm"
                          >
                            <option value="">Select action...</option>
                            <option value="no_action">No Action</option>
                            <option value="hide">Hide Content</option>
                            <option value="delete">Delete Content</option>
                            <option value="warn_user">Warn User</option>
                            <option value="suspend_user">Suspend User (24h)</option>
                          </select>

                          <input
                            type="text"
                            value={actionReason[key] || ''}
                            onChange={(e) => setActionReason(prev => ({ ...prev, [key]: e.target.value }))}
                            placeholder="Reason for action..."
                            className="flex-1 bg-gray-600 border border-gray-500 rounded px-3 py-1 text-white placeholder-gray-400 text-sm"
                          />

                          <button
                            onClick={() => handleAction(item.content_type, item.content_id, selectedAction[key])}
                            disabled={!selectedAction[key]}
                            className={`px-4 py-1 rounded text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                              selectedAction[key] ? getActionColor(selectedAction[key]) : 'bg-gray-600'
                            }`}
                          >
                            Take Action
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8">
                    <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-white mb-2">No Flagged Content</h3>
                    <p className="text-gray-400">All content is currently clean!</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {pendingReports.length > 0 ? (
                  pendingReports.map((report) => {
                    const key = `${report.content_type}-${report.content_id}`;
                    
                    return (
                      <div key={report.report_id} className="bg-gray-700 rounded-lg p-4 border border-gray-600">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <span className="px-2 py-1 rounded text-xs font-medium bg-yellow-500/20 text-yellow-400">
                                {report.report_reason.toUpperCase()}
                              </span>
                              <span className="text-gray-400 text-sm">
                                {report.content_type.charAt(0).toUpperCase() + report.content_type.slice(1)}
                              </span>
                              <span className="text-gray-400 text-sm">
                                {report.report_count} report{report.report_count !== 1 ? 's' : ''}
                              </span>
                              <span className="text-gray-500 text-xs">
                                {new Date(report.reported_at).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-gray-300 text-sm mb-2">
                              <strong>Reported by:</strong> @{report.reporter_username || 'Unknown'}
                            </p>
                            <p className="text-gray-300 text-sm mb-2">
                              <strong>Content author:</strong> @{report.content_username || 'Unknown'}
                            </p>
                            {report.report_details && (
                              <p className="text-gray-300 text-sm mb-2">
                                <strong>Details:</strong> {report.report_details}
                              </p>
                            )}
                            <div className="bg-gray-800 rounded p-3 mb-3">
                              <p className="text-gray-300 text-sm">"{report.content}"</p>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3">
                          <select
                            value={selectedAction[key] || ''}
                            onChange={(e) => setSelectedAction(prev => ({ ...prev, [key]: e.target.value }))}
                            className="bg-gray-600 border border-gray-500 rounded px-3 py-1 text-white text-sm"
                          >
                            <option value="">Select action...</option>
                            <option value="no_action">Dismiss Report</option>
                            <option value="hide">Hide Content</option>
                            <option value="delete">Delete Content</option>
                            <option value="warn_user">Warn User</option>
                            <option value="suspend_user">Suspend User (24h)</option>
                          </select>

                          <input
                            type="text"
                            value={actionReason[key] || ''}
                            onChange={(e) => setActionReason(prev => ({ ...prev, [key]: e.target.value }))}
                            placeholder="Reason for action..."
                            className="flex-1 bg-gray-600 border border-gray-500 rounded px-3 py-1 text-white placeholder-gray-400 text-sm"
                          />

                          <button
                            onClick={() => handleAction(report.content_type, report.content_id, selectedAction[key])}
                            disabled={!selectedAction[key]}
                            className={`px-4 py-1 rounded text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                              selectedAction[key] ? getActionColor(selectedAction[key]) : 'bg-gray-600'
                            }`}
                          >
                            Take Action
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8">
                    <Clock className="w-16 h-16 text-blue-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-white mb-2">No Pending Reports</h3>
                    <p className="text-gray-400">No user reports to review at this time.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
