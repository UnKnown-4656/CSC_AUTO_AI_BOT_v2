module.exports = {
    FLASK_BACKEND_URL: process.env.FLASK_BACKEND_URL || 'http://localhost:5000',
    WHATSAPP_BOT_PORT: process.env.WHATSAPP_BOT_PORT || 3001,
    ADMIN_PHONE: process.env.ADMIN_PHONE || '',
};
