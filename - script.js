
const input = document.getElementById("userInput");
const sendButton = document.getElementById("sendButton");
const chatMessages = document.getElementById("chatMessages");
const clearButton = document.getElementById("clearButton");

let isTyping = false;

// Display a message
function addMessage(message, className) {
    const messageElement = document.createElement("div");

    messageElement.classList.add("message", className);
    messageElement.textContent = message;

    chatMessages.appendChild(messageElement);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return messageElement;
}

// Get chatbot response
function getAIResponse(message) {
    const text = message.toLowerCase();

    if (/\b(hello|hi|hey)\b/.test(text)) {
        return "Hello! 👋 Welcome to Nova AI. How can I help you today?";
    }

    if (text.includes("your name")) {
        return "My name is Nova AI! ✨ Your personal assistant.";
    }

    if (text.includes("how are you")) {
        return "I'm doing great! Thanks for asking. What about you?";
    }

    if (text.includes("javascript")) {
        return "JavaScript is a programming language used to make websites interactive. It can also be used to build web applications and servers!";
    }

    if (text.includes("html")) {
        return "HTML stands for HyperText Markup Language. It creates the structure and content of a website.";
    }

    if (text.includes("css")) {
        return "CSS stands for Cascading Style Sheets. It controls the appearance, colors, layout, and design of websites.";
    }

    if (text.includes("website")) {
        return "A website is commonly built using HTML for structure, CSS for design, and JavaScript for functionality.";
    }

    if (text.includes("who created you")) {
        return "I am Nova AI, a demo chatbot created using HTML, CSS, and JavaScript!";
    }

    if (text.includes("thank")) {
        return "You're welcome! 😊 I'm happy to help.";
    }

    if (text.includes("help")) {
        return "Of course! Tell me what you need help with. I'll do my best to assist you.";
    }

    if (/\b(bye|goodbye)\b/.test(text)) {
        return "Goodbye! 👋 Thanks for chatting with Nova AI!";
    }

    return "That's an interesting question! I'm currently a demo chatbot, so my answers are limited. You can connect me to a real AI API for smarter responses.";
}

// Send message
function sendMessage() {
    const message = input.value.trim();

    if (message === "" || isTyping) return;

    addMessage(message, "user-message");

    input.value = "";

    isTyping = true;
    sendButton.disabled = true;
    sendButton.textContent = "Thinking...";

    const typingMessage = addMessage("Nova is thinking...", "bot-message");

    setTimeout(() => {
        typingMessage.remove();

        const reply = getAIResponse(message);
        addMessage(reply, "bot-message");

        isTyping = false;
        sendButton.disabled = false;
        sendButton.textContent = "Send ➤";

        input.focus();
    }, 700);
}

// Send button
sendButton.addEventListener("click", sendMessage);

// Enter key
input.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        event.preventDefault();
        sendMessage();
    }
});

// Clear chat
clearButton.addEventListener("click", function() {
    if (isTyping) return;

    chatMessages.innerHTML = "";

    addMessage(
        "Hello again! 👋 I'm Nova AI. What would you like to talk about?",
        "bot-message"
    );

    input.focus();
});
