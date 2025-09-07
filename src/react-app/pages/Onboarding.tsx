import { useAuth } from '@getmocha/users-service/react';
import { useNavigate } from 'react-router';
import { useState, useEffect } from 'react';
import { 
  User, 
  CheckCircle, 
  ArrowRight,
  ArrowLeft
} from 'lucide-react';
import { apiPost } from '@/react-app/hooks/useApi';

interface OnboardingData {
  real_name: string;
  username: string;
  phone_number: string;
}

export default function Onboarding() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [data, setData] = useState<OnboardingData>({
    real_name: '',
    username: '',
    phone_number: '',
  });

  useEffect(() => {
    if (!user) {
      navigate('/');
      return;
    }

    // Pre-fill with Google data if available
    if (user.google_user_data.name && !data.real_name) {
      setData(prev => ({
        ...prev,
        real_name: user.google_user_data.name || '',
      }));
    }
  }, [user, navigate, data.real_name]);

  const handleNext = () => {
    if (currentStep < 2) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleCompleteOnboarding = async () => {
    if (!user || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await apiPost('/api/onboarding/complete', {
        real_name: data.real_name.trim(),
        username: data.username.trim(),
        phone_number: data.phone_number.trim(),
      });

      navigate('/feed');
    } catch (error) {
      console.error('Failed to complete onboarding:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  

  if (!user) {
    return null;
  }

  const steps = [
    { number: 1, title: 'Basic Info', description: 'Tell us about yourself' },
    { number: 2, title: 'Username', description: 'Choose your handle' },
  ];

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-4 rounded-2xl w-16 h-16 mx-auto mb-4 flex items-center justify-center">
            <User className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Welcome to Revv!</h1>
          <p className="text-gray-300">Let's set up your account to ensure a safe community</p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-between mb-8">
          {steps.map((step, index) => (
            <div key={step.number} className="flex items-center">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                step.number <= currentStep
                  ? 'bg-purple-600 border-purple-600 text-white'
                  : 'border-gray-600 text-gray-400'
              }`}>
                {step.number < currentStep ? (
                  <CheckCircle className="w-6 h-6" />
                ) : (
                  <span className="font-semibold">{step.number}</span>
                )}
              </div>
              {index < steps.length - 1 && (
                <div className={`h-0.5 w-16 ml-2 ${
                  step.number < currentStep ? 'bg-purple-600' : 'bg-gray-600'
                }`} />
              )}
            </div>
          ))}
        </div>

        {/* Step Content */}
        <div className="bg-gray-800 rounded-xl border border-gray-700 p-8">
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-2xl font-bold text-white mb-2">Basic Information</h2>
                <p className="text-gray-300">We need your real name for verification purposes</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Full Legal Name *
                  </label>
                  <input
                    type="text"
                    value={data.real_name}
                    onChange={(e) => setData(prev => ({ ...prev, real_name: e.target.value }))}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="Enter your full legal name"
                    required
                  />
                  <p className="text-sm text-gray-400 mt-1">
                    This will be used for identity verification and must match your ID
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={data.phone_number}
                    onChange={(e) => setData(prev => ({ ...prev, phone_number: e.target.value }))}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
              </div>

              <button
                onClick={handleNext}
                disabled={!data.real_name.trim()}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                <span>Continue</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-2xl font-bold text-white mb-2">Choose Your Username</h2>
                <p className="text-gray-300">This is your unique handle others will see</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Username *
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400">@</span>
                  <input
                    type="text"
                    value={data.username}
                    onChange={(e) => setData(prev => ({ ...prev, username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') }))}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg pl-8 pr-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="username"
                    maxLength={20}
                    required
                  />
                </div>
                <p className="text-sm text-gray-400 mt-1">
                  Letters, numbers, and underscores only. Cannot be changed later.
                </p>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={handleBack}
                  className="flex-1 bg-gray-700 text-white py-3 rounded-lg font-medium hover:bg-gray-600 transition-colors flex items-center justify-center space-x-2"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span>Back</span>
                </button>
                <button
                  onClick={handleCompleteOnboarding}
                  disabled={!data.username.trim() || data.username.length < 3 || isSubmitting}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  <span>{isSubmitting ? 'Completing...' : 'Complete Setup'}</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          
        </div>

        {/* Footer */}
        <div className="text-center mt-6">
          <p className="text-gray-400 text-sm">
            Step {currentStep} of {steps.length} • Your data is secure and encrypted
          </p>
        </div>
      </div>
    </div>
  );
}
