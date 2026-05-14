export const defaultSettings = {
  business_name: 'Cyber Center',
  brand_short: 'CYBEROPS',
  welcome_message: 'Hello! Welcome to our Cyber Center. How can I help you today?',
  status_hint: 'Send your application or acknowledgement number to check status.',
  services: [
    'Income & Caste Certificates',
    'PAN Card (New/Correction)',
    'Aadhaar Update & E-KYC',
    'Ration Card Services',
    'Job & Scholarship Applications',
    'Exam Forms & Hall Tickets',
    'Application Status Tracking',
  ],
  support_phone: '',
  primary_color: '#2563eb',
  ai_enabled: true,
  ai_model: 'gemma3:1b',
  ai_system_prompt: 'You are a polite assistant for a Cyber Center. Your ONLY job is to greet users, handle small talk, and apologize if the system is busy. You DO NOT handle business logic, application tracking, or data entry. Keep responses short and professional. Return ONLY a JSON object: {"reply": "Your message here"}',
};

export const loadCachedSettings = () => {
  try {
    const raw = localStorage.getItem('appSettings');
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings;
  } catch {
    return defaultSettings;
  }
};

export const cacheSettings = (settings) => {
  localStorage.setItem('appSettings', JSON.stringify({ ...defaultSettings, ...settings }));
};
