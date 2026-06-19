import express from "express";
import ChatController from "../controllers/chat.controllers.js";
import { verifyAuthTokenMiddleware } from "../middlewares/auth.middleware.js";
import upload from "../config/cloudinary.config.js";

const chatRouter = express.Router();

chatRouter.use(verifyAuthTokenMiddleware());

/**
 * @swagger
 * tags:
 *   name: Chats
 *   description: "Endpoints para mensajería uno a uno y chats grupales"
 */

/**
 * @swagger
 * /api/chats:
 *   get:
 *     tags:
 *       - Chats
 *     summary: "Obtener todos los chats del usuario autenticado"
 *     description: "Devuelve una lista de conversaciones directas y grupales en las que participa el usuario actual, ordenadas por la fecha de última actualización."
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: "Lista de chats obtenida exitosamente"
 *       401:
 *         description: "No autorizado (Falta token de autenticación o es inválido)"
 *       500:
 *         description: "Error interno del servidor"
 */
chatRouter.get('/', ChatController.getMyChats);

/**
 * @swagger
 * /api/chats/direct:
 *   post:
 *     tags:
 *       - Chats
 *     summary: "Crear o recuperar chat directo (por ID o Email)"
 *     description: "Busca si ya existe un chat directo con el destinatario indicado (usando su ID o su Email). Si el usuario no está registrado en el sistema y se proporciona su Email, se le enviará un correo de invitación."
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               recipientId:
 *                 type: string
 *                 description: "ID del usuario destino (opcional si se envía email)"
 *                 example: "60c72b2f9b1d8b2d88c87123"
 *               email:
 *                 type: string
 *                 description: "Correo del usuario destino (opcional si se envía recipientId)"
 *                 example: "destinatario@correo.com"
 *     responses:
 *       200:
 *         description: "Operación exitosa. Devuelve el chat o el estado de invitación."
 *         content:
 *           application/json:
 *             example:
 *               {
 *                 "ok": true,
 *                 "status": 200,
 *                 "invited": false,
 *                 "data": { ... }
 *               }
 *       400:
 *         description: "Faltan datos obligatorios o intentaste chatear contigo mismo"
 *       401:
 *         description: "No autorizado"
 *       500:
 *         description: "Error interno del servidor"
 */
chatRouter.post('/direct', ChatController.createDirectChat);

/**
 * @swagger
 * /api/chats/group:
 *   post:
 *     tags:
 *       - Chats
 *     summary: "Crear un chat grupal"
 *     description: "Crea una nueva sala de conversación grupal con un nombre, descripción, avatar y una lista inicial de miembros."
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: "Nombre del grupo"
 *                 example: "Grupo de Estudio"
 *               description:
 *                 type: string
 *                 description: "Descripción de la temática del grupo"
 *                 example: "Para coordinar el proyecto final"
 *               avatar:
 *                 type: string
 *                 description: "URL de la imagen del grupo"
 *                 example: "https://ejemplo.com/grupo.jpg"
 *               participantIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: "Listado de IDs de los miembros iniciales"
 *                 example: ["60c72b2f9b1d8b2d88c87123", "60c72b2f9b1d8b2d88c87456"]
 *     responses:
 *       201:
 *         description: "Grupo creado exitosamente"
 *       400:
 *         description: "El nombre del grupo es obligatorio"
 *       401:
 *         description: "No autorizado"
 *       500:
 *         description: "Error interno del servidor"
 */
chatRouter.post('/group', upload.single('avatar'), ChatController.createGroupChat);

/**
 * @swagger
 * /api/chats/{chat_id}/invite:
 *   post:
 *     tags:
 *       - Chats
 *     summary: "Invitar a un nuevo miembro al grupo"
 *     description: "Agrega un usuario al grupo de chat especificado. El usuario solicitante debe ser administrador del grupo."
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chat_id
 *         required: true
 *         schema:
 *           type: string
 *         description: "ID del chat grupal"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               userToInvite:
 *                 type: string
 *                 description: "ID del usuario a invitar"
 *                 example: "60c72b2f9b1d8b2d88c87789"
 *     responses:
 *       200:
 *         description: "Usuario invitado exitosamente"
 *       400:
 *         description: "Falta el ID del usuario a invitar o ya es miembro del grupo"
 *       403:
 *         description: "No tienes permiso para invitar miembros (no eres administrador)"
 *       404:
 *         description: "Chat no encontrado o no es de tipo grupo"
 *       500:
 *         description: "Error interno del servidor"
 */
chatRouter.post("/:chat_id/invite", ChatController.inviteToGroup);

/**
 * @swagger
 * /api/chats/{chat_id}/leave:
 *   post:
 *     tags:
 *       - Chats
 *     summary: "Abandonar un grupo de chat"
 *     description: "Permite al usuario salir de un grupo. Si el usuario que se va es el único administrador, se asigna automáticamente el rol de administrador al miembro más antiguo del grupo. Si el grupo queda vacío, se elimina automáticamente."
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chat_id
 *         required: true
 *         schema:
 *           type: string
 *         description: "ID del chat grupal a abandonar"
 *     responses:
 *       200:
 *         description: "Grupo abandonado exitosamente"
 *       400:
 *         description: "No eres miembro de este grupo o el chat no es de tipo grupo"
 *       404:
 *         description: "Grupo no encontrado"
 *       500:
 *         description: "Error interno del servidor"
 */
chatRouter.post("/:chat_id/leave", ChatController.leaveGroup);

/**
 * @swagger
 * /api/chats/{chat_id}/members/{user_id}:
 *   delete:
 *     tags:
 *       - Chats
 *     summary: "Eliminar a un miembro del grupo"
 *     description: "Remueve a un miembro específico del grupo de chat. El usuario que realiza la solicitud debe tener el rol de administrador."
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chat_id
 *         required: true
 *         schema:
 *           type: string
 *         description: "ID del chat grupal"
 *       - in: path
 *         name: user_id
 *         required: true
 *         schema:
 *           type: string
 *         description: "ID del usuario a remover"
 *     responses:
 *       200:
 *         description: "Usuario eliminado exitosamente del grupo"
 *       400:
 *         description: "El chat no es un grupo, o no puedes eliminarte a ti mismo con este método"
 *       403:
 *         description: "No tienes permisos de administrador"
 *       404:
 *         description: "Grupo o miembro no encontrado"
 *       500:
 *         description: "Error interno del servidor"
 */
chatRouter.delete("/:chat_id/members/:user_id", ChatController.removeFromGroup);

/**
 * @swagger
 * /api/chats/invitation/{chat_id}/{user_id}/accept:
 *   post:
 *     tags:
 *       - Chats
 *     summary: "Aceptar invitación a un chat grupal"
 *     description: "Permite al usuario aceptar una invitación a un chat grupal. El usuario solicitante debe tener el rol de usuario."
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chat_id
 *         required: true
 *         schema:
 *           type: string
 *         description: "ID del chat grupal"
 *       - in: path
 *         name: user_id
 *         required: true
 *         schema:
 *           type: string
 *         description: "ID del usuario que acepta la invitación"
 *     responses:
 *       200:
 *         description: "Invitación aceptada exitosamente"
 *       400:
 *         description: "El chat no es un grupo, o no puedes aceptar la invitación con este método"
 *       403:
 *         description: "No tienes permisos de usuario"
 *       404:
 *         description: "Chat o usuario no encontrado"
 *       500:
 *         description: "Error interno del servidor"
 */
chatRouter.post("/invitation/:chat_id/:user_id/accept", ChatController.acceptInvitation);

/**
 * @swagger
 * /api/chats/invitation/{chat_id}/{user_id}/reject:
 *   post:
 *     tags:
 *       - Chats
 *     summary: "Rechazar invitación a un chat grupal"
 *     description: "Permite al usuario rechazar una invitación a un chat grupal. El usuario solicitante debe tener el rol de usuario."
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chat_id
 *         required: true
 *         schema:
 *           type: string
 *         description: "ID del chat grupal"
 *       - in: path
 *         name: user_id
 *         required: true
 *         schema:
 *           type: string
 *         description: "ID del usuario que rechaza la invitación"
 *     responses:
 *       200:
 *         description: "Invitación rechazada exitosamente"
 *       400:
 *         description: "El chat no es un grupo, o no puedes rechazar la invitación con este método"
 *       403:
 *         description: "No tienes permisos de usuario"
 *       404:
 *         description: "Chat o usuario no encontrado"
 *       500:
 *         description: "Error interno del servidor"
 */
chatRouter.post("/invitation/:chat_id/:user_id/reject", ChatController.rejectInvitation);

/**
 * @swagger
 * /api/chats/{chat_id}/details:
 *   put:
 *     tags:
 *       - Chats
 *     summary: "Actualizar detalles de un grupo"
 *     description: "Permite al administrador actualizar el nombre, descripción o avatar del grupo de chat."
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chat_id
 *         required: true
 *         schema:
 *           type: string
 *         description: "ID del chat grupal"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: "Nuevo nombre del grupo"
 *                 example: "Equipo de Desarrollo"
 *               description:
 *                 type: string
 *                 description: "Nueva descripción del grupo"
 *                 example: "Grupo de trabajo para el proyecto BayApp"
 *               avatar:
 *                 type: string
 *                 description: "Nueva URL del avatar del grupo"
 *                 example: "https://example.com/avatar.jpg"
 *     responses:
 *       200:
 *         description: "Detalles del grupo actualizados exitosamente"
 *       400:
 *         description: "Falta el nombre del grupo"
 *       403:
 *         description: "No tienes permisos de administrador"
 *       404:
 *         description: "Grupo no encontrado o no es de tipo grupo"
 *       500:
 *         description: "Error interno del servidor"
 */
chatRouter.put("/:chat_id/details", upload.single('avatar'), ChatController.updateGroupDetails);

export default chatRouter;
