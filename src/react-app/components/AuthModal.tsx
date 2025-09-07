import { useAuth } from '@getmocha/users-service/react';
import { useState } from 'react';
import { 
  X, 
  Mail, 
  Phone, 
  ArrowRight,
  AlertCircle,
  Chrome
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { redirectToLogin } = useAuth();
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    try {
      await redirectToLogin();
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  const handleEmailLogin = () => {
    // This would be implemented with a custom email/password system
    console.log('Email login not yet implemented');
  };

  const handlePhoneLogin = () => {
    // This would be implemented with SMS verification
    console.log('Phone login not yet implemented');
  };

  

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 w-full max-w-md relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-white mb-2">Join Revv</h2>
          <p className="text-gray-300">
            Connect with car enthusiasts, buy and sell, discover events
          </p>
        </div>

        {!selectedMethod ? (
          /* Method Selection */
          <div className="space-y-3">
            {/* Google */}
            <button
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center space-x-3 bg-white text-gray-900 py-3 rounded-lg font-medium hover:bg-gray-100 transition-colors"
            >
              <Chrome className="w-5 h-5" />
              <span>Continue with Google</span>
            </button>

            {/* Apple - Coming Soon */}
            <button
              onClick={() => setSelectedMethod('apple')}
              disabled
              className="w-full flex items-center justify-center space-x-3 bg-gray-700 text-gray-400 py-3 rounded-lg font-medium cursor-not-allowed relative"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.017 0C8.438 0 8.006.011 7.955.048 5.537.228 3.617 1.096 2.29 2.608.687 4.373.024 6.659.024 9.192c0 4.301 2.256 7.809 6.993 7.809 1.555 0 2.793-.828 3.793-1.845.447-.457.854-.97 1.207-1.525.353.555.76 1.068 1.207 1.525 1 1.017 2.238 1.845 3.793 1.845 4.737 0 6.993-3.508 6.993-7.809 0-2.533-.663-4.819-2.266-6.584C20.408 1.096 18.488.228 16.07.048 16.019.011 15.587 0 12.017 0z"/>
              </svg>
              <span>Continue with Apple</span>
              <span className="absolute top-1 right-2 text-xs text-purple-400 bg-purple-400/10 px-2 py-0.5 rounded">
                Soon
              </span>
            </button>

            {/* Email - Coming Soon */}
            <button
              onClick={() => setSelectedMethod('email')}
              disabled
              className="w-full flex items-center justify-center space-x-3 bg-gray-700 text-gray-400 py-3 rounded-lg font-medium cursor-not-allowed relative"
            >
              <Mail className="w-5 h-5" />
              <span>Continue with Email</span>
              <span className="absolute top-1 right-2 text-xs text-purple-400 bg-purple-400/10 px-2 py-0.5 rounded">
                Soon
              </span>
            </button>

            {/* Phone - Coming Soon */}
            <button
              onClick={() => setSelectedMethod('phone')}
              disabled
              className="w-full flex items-center justify-center space-x-3 bg-gray-700 text-gray-400 py-3 rounded-lg font-medium cursor-not-allowed relative"
            >
              <Phone className="w-5 h-5" />
              <span>Continue with Phone</span>
              <span className="absolute top-1 right-2 text-xs text-purple-400 bg-purple-400/10 px-2 py-0.5 rounded">
                Soon
              </span>
            </button>

            {/* Notice */}
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 mt-6">
              <div className="flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <p className="text-blue-300 font-medium mb-1">Verification Required</p>
                  <p className="text-blue-200">
                    All new accounts require ID verification and facial verification to maintain community trust and prevent fake profiles.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Selected Method Form */
          <div className="space-y-4">
            <button
              onClick={() => setSelectedMethod('')}
              className="text-gray-400 hover:text-white text-sm flex items-center space-x-1"
            >
              <span>← Back to options</span>
            </button>

            {selectedMethod === 'email' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white">Sign in with Email</h3>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <button
                  onClick={handleEmailLogin}
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all flex items-center justify-center space-x-2"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            )}

            {selectedMethod === 'phone' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white">Sign in with Phone</h3>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter your phone number"
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <button
                  onClick={handlePhoneLogin}
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all flex items-center justify-center space-x-2"
                >
                  <span>Send Code</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Terms */}
        <p className="text-gray-400 text-xs text-center mt-6">
          By continuing, you agree to Revv's Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}
