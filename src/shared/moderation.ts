// Content moderation utilities and types

export interface ModerationResult {
  isBlocked: boolean;
  flags: string[];
  confidenceScore: number;
  reason?: string;
}

export interface ContentReport {
  id: number;
  reporter_user_id: string;
  content_type: 'post' | 'comment' | 'listing';
  content_id: number;
  report_reason: string;
  report_details?: string;
  status: 'pending' | 'reviewed' | 'dismissed' | 'actioned';
  reviewed_by?: string;
  reviewed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ContentFlag {
  id: number;
  content_type: 'post' | 'comment' | 'listing';
  content_id: number;
  flag_type: string;
  flag_reason: string;
  confidence_score?: number;
  status: 'active' | 'resolved' | 'dismissed';
  resolved_by?: string;
  resolved_at?: string;
  created_at: string;
  updated_at: string;
}

// Suspicious patterns for auto-flagging
const SPAM_PATTERNS = [
  /click\s+here|visit\s+my\s+website/i,
  /earn\s+money|make\s+\$\d+/i,
  /limited\s+time\s+offer|act\s+now/i,
  /guaranteed\s+results|100%\s+free/i,
  /www\./g, // Multiple website links
  /follow\s+me\s+on/i,
];

const SCAM_PATTERNS = [
  /wire\s+transfer|western\s+union/i,
  /urgent|asap|immediate/i,
  /overseas|shipping\s+agent/i,
  /paypal\s+friends|friends\s+and\s+family/i,
  /cashier\s*'?s?\s+check|money\s+order/i,
  /inheritance|lottery|prize/i,
  /advance\s+fee|processing\s+fee/i,
];

const INAPPROPRIATE_PATTERNS = [
  /\b(fuck|shit|damn|bitch|asshole)\b/i,
  /kill\s+yourself|kys/i,
  /racial\s+slur|hate\s+speech/i,
];

const FAKE_LISTING_PATTERNS = [
  /too\s+good\s+to\s+be\s+true/i,
  /must\s+sell\s+today|leaving\s+country/i,
  /cash\s+only|no\s+checks/i,
  /contact\s+me\s+off\s+platform/i,
];

// Keywords that indicate potential issues
const SUSPICIOUS_KEYWORDS = [
  'bitcoin', 'cryptocurrency', 'investment opportunity',
  'get rich quick', 'multilevel marketing', 'pyramid scheme',
  'work from home', 'easy money', 'no experience required'
];

export function moderateContent(content: string, contentType: 'post' | 'comment' | 'listing'): ModerationResult {
  const flags: string[] = [];
  let maxConfidence = 0;
  let reason = '';

  // Check for spam patterns
  const spamMatches = SPAM_PATTERNS.filter(pattern => pattern.test(content));
  if (spamMatches.length > 0) {
    flags.push('spam');
    maxConfidence = Math.max(maxConfidence, 0.7);
    reason = 'Contains spam-like content';
  }

  // Check for scam patterns
  const scamMatches = SCAM_PATTERNS.filter(pattern => pattern.test(content));
  if (scamMatches.length > 0) {
    flags.push('scam');
    maxConfidence = Math.max(maxConfidence, 0.9);
    reason = 'Contains potential scam indicators';
  }

  // Check for inappropriate content
  const inappropriateMatches = INAPPROPRIATE_PATTERNS.filter(pattern => pattern.test(content));
  if (inappropriateMatches.length > 0) {
    flags.push('inappropriate');
    maxConfidence = Math.max(maxConfidence, 0.8);
    reason = 'Contains inappropriate language';
  }

  // Check for fake listing patterns (marketplace only)
  if (contentType === 'listing') {
    const fakeMatches = FAKE_LISTING_PATTERNS.filter(pattern => pattern.test(content));
    if (fakeMatches.length > 0) {
      flags.push('fake_listing');
      maxConfidence = Math.max(maxConfidence, 0.6);
      reason = 'Contains suspicious listing indicators';
    }
  }

  // Check for suspicious keywords
  const suspiciousCount = SUSPICIOUS_KEYWORDS.filter(keyword => 
    content.toLowerCase().includes(keyword.toLowerCase())
  ).length;

  if (suspiciousCount >= 2) {
    flags.push('suspicious');
    maxConfidence = Math.max(maxConfidence, 0.5);
    reason = 'Contains multiple suspicious keywords';
  }

  // Check for excessive capitalization
  const capsRatio = (content.match(/[A-Z]/g) || []).length / content.length;
  if (capsRatio > 0.5 && content.length > 20) {
    flags.push('spam');
    maxConfidence = Math.max(maxConfidence, 0.4);
    reason = 'Excessive use of capital letters';
  }

  // Check for repeated characters or words
  if (/(.)\1{4,}/.test(content) || /(\b\w+\b)(\s+\1){3,}/.test(content)) {
    flags.push('spam');
    maxConfidence = Math.max(maxConfidence, 0.6);
    reason = 'Contains repetitive content';
  }

  // Auto-block high confidence issues
  const isBlocked = maxConfidence >= 0.8;

  return {
    isBlocked,
    flags: Array.from(new Set(flags)),
    confidenceScore: maxConfidence,
    reason: reason || undefined
  };
}

export const REPORT_REASONS = [
  { value: 'spam', label: 'Spam or unwanted content' },
  { value: 'harassment', label: 'Harassment or bullying' },
  { value: 'scam', label: 'Scam or fraudulent activity' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'fake_listing', label: 'Fake or misleading listing' },
  { value: 'copyright', label: 'Copyright violation' },
  { value: 'misinformation', label: 'False information' },
  { value: 'other', label: 'Other' }
] as const;

export type ReportReason = typeof REPORT_REASONS[number]['value'];

export function getModerationSeverity(flags: string[]): 'low' | 'medium' | 'high' {
  if (flags.includes('scam') || flags.includes('harassment')) {
    return 'high';
  }
  if (flags.includes('inappropriate') || flags.includes('fake_listing')) {
    return 'medium';
  }
  return 'low';
}

export function getModerationColor(severity: 'low' | 'medium' | 'high'): string {
  switch (severity) {
    case 'high': return 'text-red-400';
    case 'medium': return 'text-yellow-400';
    case 'low': return 'text-blue-400';
  }
}
