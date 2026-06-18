import Chat from "../models/chat.model.js";
import ServerError from "../helpers/serverError.helper.js";

export async function verifyChatParticipant(req, res, next) {
    try {
        const { chat_id } = req.params;
        const currentUserId = req.user.user_id;

        if (!chat_id) {
            throw new ServerError("ID de chat no proporcionado", 400);
        }

        const chat = await Chat.findById(chat_id);
        if (!chat) {
            throw new ServerError("Chat no encontrado", 404);
        }

        const isParticipant = chat.participants.some(
            p => p.user.toString() === currentUserId
        );

        if (!isParticipant) {
            throw new ServerError("No tienes acceso a este chat", 403);
        }

        req.chat = chat;
        next();
    } catch (error) {
        next(error);
    }
}
