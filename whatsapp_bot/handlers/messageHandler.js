const axios = require('axios');
const config = require('../../config/bot_config');

const handleIncomingMessage = async (client, msg) => {
    // Avoid processing group messages
    if (msg.from.includes('@g.us')) return;

    const startTime = Date.now();
    console.log(`[NODE] Processing message from ${msg.from}`);

    const messageData = {
        from: msg.from,
        body: msg.body || '',
        timestamp: msg.timestamp,
        hasMedia: msg.hasMedia,
        messageId: msg.id.id
    };

    if (msg.hasMedia) {
        try {
            console.log('[NODE] Downloading media...');
            const media = await msg.downloadMedia();
            if (media) {
                messageData.media = {
                    mimetype: media.mimetype,
                    data: media.data,
                    filename: media.filename
                };
                console.log(`[NODE] Media downloaded: ${media.mimetype}`);
            }
        } catch (error) {
            console.error('[NODE] Media download failed:', error.message);
        }
    }

    // Forward to Flask Backend with timeout
    try {
        console.log(`[NODE] Forwarding to Flask: ${config.FLASK_BACKEND_URL}/api/whatsapp/webhook`);
        
        const response = await axios.post(`${config.FLASK_BACKEND_URL}/api/whatsapp/webhook`, messageData, {
            timeout: 30000, // 30 second timeout for Ollama reasoning
            headers: { 'Content-Type': 'application/json' }
        });

        if (response.data && response.data.success && response.data.data && response.data.data.reply) {
            const reply = response.data.data.reply;
            console.log(`[REPLY] Sending to ${msg.from}: ${reply.substring(0, 50)}...`);
            await client.sendMessage(msg.from, reply);
            console.log(`[REPLY] Message sent successfully in ${Date.now() - startTime}ms`);
        } else {
            console.warn('[NODE] Flask returned success but no reply text:', response.data);
            await client.sendMessage(msg.from, "I received your message but I'm having trouble generating a response. How else can I help?");
        }
    } catch (error) {
        console.error('[NODE] Flask request failed:', error.message);
        
        let errorMessage = "Sorry, I'm having technical difficulties. Please try again in a moment.";
        if (error.code === 'ECONNABORTED') {
            errorMessage = "The server is taking too long to respond. Please try again shortly.";
        } else if (error.response && error.response.status === 500) {
            errorMessage = "Internal server error. Our team has been notified.";
        }

        try {
            await client.sendMessage(msg.from, errorMessage);
            console.log('[REPLY] Sent fallback error message to user');
        } catch (sendError) {
            console.error('[REPLY] Failed to send fallback message:', sendError.message);
        }
    }
};

module.exports = {
    handleIncomingMessage
};
