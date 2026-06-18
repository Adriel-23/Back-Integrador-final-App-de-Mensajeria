import express from "express";
import messageController from "../controllers/message.controller.js";
import { verifyAuthTokenMiddleware } from "../middlewares/auth.middleware.js";
import { verifyChatParticipant } from "../middlewares/chat.middleware.js";

const messageRouter = express.Router();

messageRouter.use(verifyAuthTokenMiddleware());

/**
 * @swagger
 * tags:
 *   name: Messages
 *   description: "Endpoints para envío de mensajes e integración con el Asistente IA"
 */

/**
 * @swagger
 * /api/messages/{chat_id}:
 *   get:
 *     tags:
 *       - Messages
 *     summary: "Obtener el historial de mensajes de un chat"
 *     description: "Devuelve todos los mensajes correspondientes a un chat específico, ordenados cronológicamente. Requiere que el usuario autenticado sea participante del chat."
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chat_id
 *         required: true
 *         schema:
 *           type: string
 *         description: "ID del chat del que se desean recuperar los mensajes"
 *     responses:
 *       200:
 *         description: "Historial de mensajes recuperado exitosamente"
 *       401:
 *         description: "No autorizado"
 *       403:
 *         description: "Prohibido (El usuario no tiene acceso a esta conversación)"
 *       404:
 *         description: "Chat no encontrado"
 *       500:
 *         description: "Error interno del servidor"
 */
messageRouter.get(
    "/:chat_id",
    verifyChatParticipant,
    messageController.getChatMessages
);

/**
 * @swagger
 * /api/messages/{chat_id}:
 *   post:
 *     tags:
 *       - Messages
 *     summary: "Enviar un mensaje"
 *     description: "Registra un nuevo mensaje en el chat especificado. Actualiza la fecha de modificación del chat (`updatedAt`)."
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chat_id
 *         required: true
 *         schema:
 *           type: string
 *         description: "ID del chat al que se envía el mensaje"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - content
 *             properties:
 *               content:
 *                 type: string
 *                 description: "Contenido del mensaje de texto"
 *                 example: "Hola, ¿cómo van con el proyecto?"
 *     responses:
 *       201:
 *         description: "Mensaje creado y enviado exitosamente"
 *       400:
 *         description: "El contenido del mensaje no puede estar vacío"
 *       401:
 *         description: "No autorizado"
 *       403:
 *         description: "Prohibido (El usuario no pertenece al chat)"
 *       404:
 *         description: "Chat no encontrado"
 *       500:
 *         description: "Error interno del servidor"
 */
messageRouter.post(
    "/:chat_id",
    verifyChatParticipant,
    messageController.sendMessage
);

/**
 * @swagger
 * /api/messages/{chat_id}/query-ai:
 *   post:
 *     tags:
 *       - Messages
 *     summary: "Consultar al Asistente IA"
 *     description: "Envía una pregunta al Asistente IA de BayApp. El Asistente analiza los últimos 50 mensajes del chat para responder con precisión y registrar tanto la pregunta como la respuesta en el historial de mensajes de la conversación."
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chat_id
 *         required: true
 *         schema:
 *           type: string
 *         description: "ID del chat"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - question
 *             properties:
 *               question:
 *                 type: string
 *                 description: "Pregunta o solicitud para el asistente de IA"
 *                 example: "¿Qué se habló en este chat recientemente?"
 *     responses:
 *       201:
 *         description: "Consulta resuelta y guardada exitosamente"
 *       400:
 *         description: "La pregunta no puede estar vacía"
 *       401:
 *         description: "No autorizado"
 *       403:
 *         description: "Prohibido"
 *       500:
 *         description: "Error interno del servidor"
 */
messageRouter.post(
    "/:chat_id/query-ai",
    verifyChatParticipant,
    messageController.queryAi
);

export default messageRouter;
