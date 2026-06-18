import Message from "../models/message.model.js";
import Chat from "../models/chat.model.js";
import ServerError from "../helpers/serverError.helper.js";
import { OpenAI } from "openai";
import ENVIRONMENT from "../config/environment.config.js";

const openai = new OpenAI({
    baseURL: ENVIRONMENT.AI_BASE_URL,
    apiKey: ENVIRONMENT.AI_API_KEY
});

class MessageController {

    async getChatMessages(req, res, next) {
        try {
            const { chat_id } = req.params;
            const currentUserId = req.user.user_id;

            // Reset unreadCount for the current user
            const chat = await Chat.findById(chat_id);
            if (chat) {
                let updated = false;
                chat.participants.forEach(p => {
                    if (p.user.toString() === currentUserId.toString() && p.unreadCount > 0) {
                        p.unreadCount = 0;
                        updated = true;
                    }
                });
                if (updated) {
                    await chat.save();
                }
            }

            const messages = await Message.find({ chat: chat_id })
                .populate("sender", "name nickname avatar")
                .sort({ createdAt: 1 });

            const enrichedMessages = messages.map(msg => {
                return {
                    ...msg.toObject(),
                    sendByMe: msg.sender && msg.sender._id.toString() === currentUserId.toString()
                };
            });
            res.status(200).json({
                ok: true,
                status: 200,
                data: enrichedMessages
            });
        } catch (error) {
            next(error);
        }
    }

    async sendMessage(req, res, next) {
        try {
            const { chat_id } = req.params;
            const currentUserId = req.user.user_id;
            const { content } = req.body;

            if (!content || content.trim() === "") {
                throw new ServerError("El contenido del mensaje no puede estar vacío", 400);
            }

            const newMessage = new Message({
                chat: chat_id,
                sender: currentUserId,
                content: content,
                isAi: false
            });

            await newMessage.save();

            const populatedMessage = await Message.findById(newMessage._id)
                .populate("sender", "name nickname avatar");

            const chat = req.chat;
            chat.updatedAt = new Date();

            chat.participants.forEach(p => {
                if (p.user.toString() !== currentUserId.toString()) {
                    p.unreadCount = (p.unreadCount || 0) + 1;
                }
            });

            await chat.save();

            const enrichedMessage = {
                ...populatedMessage.toObject(),
                sendByMe: true
            };

            res.status(201).json({
                ok: true,
                status: 201,
                data: enrichedMessage
            });
        } catch (error) {
            next(error);
        }
    }



    async queryAi(req, res, next) {
        try {
            const { chat_id } = req.params;
            const currentUserId = req.user.user_id;
            const { question } = req.body;

            if (!question || question.trim() === "") {
                throw new ServerError("La pregunta para la IA no puede estar vacía", 400);
            }

            const messages = await Message.find({ chat: chat_id })
                .populate("sender", "name")
                .sort({ createdAt: -1 })
                .limit(50);

            messages.reverse();

            const chatInfo = await Chat.findById(chat_id).populate("participants.user", "name");
            let chatCreationDate = chatInfo.createdAt;
            if (chatInfo.type === 'direct') {
                const firstMessage = await Message.findOne({ chat: chat_id }).sort({ createdAt: 1 });
                if (firstMessage) {
                    chatCreationDate = firstMessage.createdAt;
                }
            }
            
            const participantNames = chatInfo.participants.map(p => p.user ? p.user.name : "Usuario Desconocido").join(", ");
            const chatTypeStr = chatInfo.type === 'group' ? 'Grupo' : 'Chat Directo';
            
            const chatDetailsText = `Detalles del Chat:
            - Tipo: ${chatTypeStr}
            - Fecha de creación/inicio: ${chatCreationDate.toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}
            - Participantes: ${participantNames}`;

            const chatHistoryText = messages.map(m => {
                const senderName = m.isAi
                    ? (m.sender ? "Usuario (Pregunta a IA)" : "Asistente IA")
                    : (m.sender ? m.sender.name : "Usuario Desconocido");
                return `[${senderName}]: ${m.content}`;
            }).join("\n");

            const systemPrompt = `
            Eres un asistente de Inteligencia Artificial integrado en una aplicación de chat llamada BayApp (WhatsApp Clone). 
            Tu tarea es responder preguntas del usuario basándote únicamente en el historial de la conversación que se te proporciona. 
            Si la respuesta no se puede deducir del historial, dilo amablemente. Sé claro, amigable y muy conciso.
            No repitas frase por frase los mensajes de los usuarios, deberás resumir la conversación de forma breve y concisa cuando se te pida saber de que trata el chat.
            Si preguntan sobre los participantes menciona a quienes estén en el chat hayan enviado o no mensajes, no inventes personas ni datos que no estén en el historial, no te menciones a vos misma y responde de forma natural.
            No respondas preguntas que no tengan que ver con el historial de la conversación, si preguntan algo que no tiene que ver con el historial, dile amablemente que no puedes responder esa pregunta.
            Si te preguntan sobre vos misma, di que sos un asistente de IA integrado en una aplicación de chat llamada BayApp y que tu nombre es Bayis. No agregues informacion que no sea necesaria y que no se te solicite.
            `;

            const userPrompt = `
            ${chatDetailsText}

            Historial de conversación reciente del chat:
            ${chatHistoryText}

            Pregunta del usuario sobre el chat: "${question}"
            `;

            const completion = await openai.chat.completions.create({
                model: ENVIRONMENT.AI_MODEL,
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt }
                ]
            });

            const aiResponseText = completion.choices[0].message.content;

            const userQuestionMsg = new Message({
                chat: chat_id,
                sender: currentUserId,
                content: question,
                isAi: true
            });
            await userQuestionMsg.save();

            const aiResponseMsg = new Message({
                chat: chat_id,
                sender: null,
                content: aiResponseText,
                isAi: true
            });
            await aiResponseMsg.save();

            const chat = req.chat;
            chat.updatedAt = new Date();

            chat.participants.forEach(p => {
                if (p.user.toString() !== currentUserId.toString()) {
                    p.unreadCount = (p.unreadCount || 0) + 1;
                }
            });

            await chat.save();

            const populatedQuestion = await Message.findById(userQuestionMsg._id)
                .populate("sender", "name nickname avatar");

            res.status(201).json({
                ok: true,
                status: 201,
                data: {
                    question: populatedQuestion,
                    response: aiResponseMsg
                }
            });
        } catch (error) {
            next(error);
        }
    }

}

export default new MessageController();
