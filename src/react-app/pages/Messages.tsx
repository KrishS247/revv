import { useState, useEffect } from 'react';
import { useAuth } from '@getmocha/users-service/react';
import { useNavigate, useSearchParams } from 'react-router';
import { MessageCircle, Search, Send, ArrowLeft } from 'lucide-react';
import Layout from '@/react-app/components/Layout';
import { useApi, apiPost } from '@/react-app/hooks/useApi';
import { Conversation, Message } from '@/shared/types';
import { formatDistanceToNow } from 'date-fns';

export default function Messages() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [selectedConversation, setSelectedConversation] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch conversations
  const { data: conversations, loading: conversationsLoading, refetch: refetchConversations } = useApi<Conversation[]>(
    user ? '/api/conversations' : '',
    [user?.id]
  );

  // Fetch messages for selected conversation
  const { data: messages, loading: messagesLoading, refetch: refetchMessages } = useApi<Message[]>(
    selectedConversation ? `/api/conversations/${selectedConversation}/messages` : '',
    [selectedConversation]
  );

  // Get unread count
  const { data: unreadData } = useApi<{unread_count: number}>(
    user ? '/api/messages/unread-count' : '',
    [user?.id]
  );

  useEffect(() => {
    if (!user) {
      navigate('/');
    }
  }, [user, navigate]);

  useEffect(() => {
    // Handle conversation parameter from URL
    const conversationParam = searchParams.get('conversation');
    if (conversationParam && conversations) {
      const conversationId = parseInt(conversationParam);
      const conversation = conversations.find(c => c.id === conversationId);
      if (conversation) {
        setSelectedConversation(conversationId);
      }
    }
  }, [searchParams, conversations]);

  useEffect(() => {
    // Mark messages as read when viewing a conversation
    if (selectedConversation && user) {
      apiPost(`/api/conversations/${selectedConversation}/mark-read`, {})
        .then(() => {
          refetchConversations();
        })
        .catch(console.error);
    }
  }, [selectedConversation, user, refetchConversations]);

  const filteredConversations = conversations?.filter(conv =>
    conv.other_user_name?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const selectedConv = conversations?.find(c => c.id === selectedConversation);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConversation || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await apiPost(`/api/conversations/${selectedConversation}/messages`, {
        content: newMessage.trim()
      });
      
      setNewMessage('');
      refetchMessages();
      refetchConversations();
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto h-[calc(100vh-4rem)]">
        <div className="flex h-full bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
          {/* Conversations List */}
          <div className={`flex-shrink-0 w-full md:w-80 border-r border-gray-700 flex flex-col ${selectedConversation ? 'hidden md:flex' : ''}`}>
            {/* Header */}
            <div className="p-4 border-b border-gray-700">
              <h1 className="text-xl font-bold text-white flex items-center space-x-2">
                <MessageCircle className="w-6 h-6" />
                <span>Messages</span>
                {unreadData && unreadData.unread_count > 0 && (
                  <span className="bg-red-500 text-white text-xs rounded-full px-2 py-1">
                    {unreadData.unread_count}
                  </span>
                )}
              </h1>
              
              {/* Search */}
              <div className="mt-4 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg pl-10 pr-4 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Conversations */}
            <div className="flex-1 overflow-y-auto">
              {conversationsLoading ? (
                <div className="p-4 text-center">
                  <div className="animate-spin w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full mx-auto"></div>
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="p-4 text-center text-gray-400">
                  <MessageCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No conversations yet</p>
                  <p className="text-sm">Start messaging from user profiles!</p>
                </div>
              ) : (
                filteredConversations.map((conversation) => (
                  <button
                    key={conversation.id}
                    onClick={() => setSelectedConversation(conversation.id)}
                    className={`w-full p-4 text-left hover:bg-gray-700 transition-colors border-b border-gray-700/50 ${
                      selectedConversation === conversation.id ? 'bg-gray-700' : ''
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className="flex-shrink-0 relative">
                        <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                          {conversation.other_user_image ? (
                            <img 
                              src={conversation.other_user_image} 
                              alt={conversation.other_user_name || 'User'} 
                              className="w-full h-full rounded-full object-cover"
                            />
                          ) : (
                            <span className="text-white font-semibold leading-none flex items-center justify-center w-full h-full">
                              {(conversation.other_user_name || 'U').charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        {conversation.unread_count > 0 && (
                          <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                            {conversation.unread_count > 9 ? '9+' : conversation.unread_count}
                          </div>
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h3 className="font-semibold text-white truncate">
                            {conversation.other_user_name || 'Unknown User'}
                          </h3>
                          {conversation.last_message_time && (
                            <span className="text-xs text-gray-400">
                              {formatDistanceToNow(new Date(conversation.last_message_time), { addSuffix: true })}
                            </span>
                          )}
                        </div>
                        {conversation.last_message_content && (
                          <p className={`text-sm truncate ${conversation.unread_count > 0 ? 'text-white font-medium' : 'text-gray-400'}`}>
                            {conversation.last_message_content}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Chat Area */}
          <div className={`flex-1 flex flex-col ${!selectedConversation ? 'hidden md:flex' : ''}`}>
            {selectedConversation && selectedConv ? (
              <>
                {/* Chat Header */}
                <div className="p-4 border-b border-gray-700 flex items-center space-x-3">
                  <button
                    onClick={() => setSelectedConversation(null)}
                    className="md:hidden text-gray-400 hover:text-white"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  
                  <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                    {selectedConv.other_user_image ? (
                      <img 
                        src={selectedConv.other_user_image} 
                        alt={selectedConv.other_user_name || 'User'} 
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-white font-semibold leading-none flex items-center justify-center w-full h-full">
                        {(selectedConv.other_user_name || 'U').charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  
                  <div>
                    <h2 className="font-semibold text-white">
                      {selectedConv.other_user_name || 'Unknown User'}
                    </h2>
                    <p className="text-sm text-gray-400">Active now</p>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messagesLoading ? (
                    <div className="text-center">
                      <div className="animate-spin w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full mx-auto"></div>
                    </div>
                  ) : messages && messages.length > 0 ? (
                    messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.sender_id === user.id ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                          message.sender_id === user.id
                            ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white'
                            : 'bg-gray-700 text-white'
                        }`}>
                          <p className="break-words">{message.content}</p>
                          <p className={`text-xs mt-1 ${
                            message.sender_id === user.id ? 'text-purple-100' : 'text-gray-400'
                          }`}>
                            {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-gray-400 py-8">
                      <MessageCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>No messages yet. Start the conversation!</p>
                    </div>
                  )}
                </div>

                {/* Message Input */}
                <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-700">
                  <div className="flex items-center space-x-3">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type a message..."
                      className="flex-1 bg-gray-700 border border-gray-600 rounded-full px-4 py-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      maxLength={1000}
                      disabled={isSubmitting}
                    />
                    <button
                      type="submit"
                      disabled={!newMessage.trim() || isSubmitting}
                      className="bg-gradient-to-r from-purple-600 to-pink-600 text-white p-2 rounded-full hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </form>
              </>
            ) : (
              // No conversation selected
              <div className="flex-1 flex items-center justify-center text-gray-400">
                <div className="text-center">
                  <MessageCircle className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <h2 className="text-xl font-semibold mb-2">Select a conversation</h2>
                  <p>Choose a conversation from the sidebar to start messaging</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
