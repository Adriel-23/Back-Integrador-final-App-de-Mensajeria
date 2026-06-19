import Chat from "../models/chat.model.js";
import User from "../models/user.model.js";
import Message from "../models/message.model.js";
import ServerError from "../helpers/serverError.helper.js";
import mailTransporter from "../config/mail.config.js";
import ENVIRONMENT from "../config/environment.config.js";


class ChatController {
    async getMyChats(req, res, next) {
        try {
            const currentUserId = req.user.user_id;

            const chats = await Chat.find({
                'participants.user': currentUserId
            }).populate('participants.user', 'name nickname avatar description email')
                .populate('participants.invitedBy', 'name nickname')
                .sort({ updatedAt: -1 });

            const enrichedChats = await Promise.all(chats.map(async (chat) => {
                let chatName = chat.name;
                let chatAvatar = chat.avatar;
                let chatDescription = chat.description;

                let participantEmail = "";
                let participantNickname = "";
                let participantName = "";

                if (chat.type === 'direct') {
                    const otherParticipant = chat.participants.find(
                        p => p.user && p.user._id.toString() !== currentUserId.toString()
                    );
                    if (otherParticipant && otherParticipant.user) {
                        chatName = otherParticipant.user.nickname || otherParticipant.user.name;
                        chatAvatar = otherParticipant.user.avatar || "";
                        chatDescription = otherParticipant.user.description;
                        participantEmail = otherParticipant.user.email || "";
                        participantNickname = otherParticipant.user.nickname || "";
                        participantName = otherParticipant.user.name || "";
                    }
                }

                const lastMessage = await Message.findOne({ chat: chat._id }).sort({ createdAt: -1 });

                const myParticipant = chat.participants.find(
                    p => p.user && p.user._id.toString() === currentUserId.toString()
                );
                const unreadCount = myParticipant ? (myParticipant.unreadCount || 0) : 0;

                return {
                    ...chat.toObject(),
                    chatName,
                    participantEmail,
                    participantNickname,
                    participantName,
                    chatAvatar,
                    chatDescription,
                    unreadCount,
                    lastMessage: lastMessage ? {
                        content: lastMessage.content,
                        createdAt: lastMessage.createdAt,
                        sendByMe: lastMessage.sender && lastMessage.sender.toString() === currentUserId.toString()
                    } : null
                };
            }));

            res.status(200).json({
                ok: true,
                status: 200,
                data: enrichedChats
            });
        }
        catch (error) {
            next(error);
        }
    }


    async createDirectChat(req, res, next) {
        try {
            const currentUserId = req.user.user_id;
            const { recipientId, searchQuery } = req.body;

            if (!recipientId && !searchQuery) {
                throw new ServerError("Debe proporcionar el id o el email del destinatario", 400);
            }

            let finalRecipientId = recipientId;

            if (searchQuery) {
                if (searchQuery.toLowerCase() === req.user.email.toLowerCase()) {
                    throw new ServerError("No puedes iniciar un chat contigo mismo", 400);
                }

                if (searchQuery.includes('@')) {
                    const recipientUser = await User.findOne({ email: searchQuery.toLowerCase() });

                    if (!recipientUser) {
                        const currentUserName = req.user.name;
                        const currentUserEmail = req.user.email;
                        const registrationUrl = `${ENVIRONMENT.URL_FRONTEND}/register?invitedBy=${encodeURIComponent(currentUserName)}`;

                        await mailTransporter.sendMail({
                            to: searchQuery,
                            from: ENVIRONMENT.MAIL_USERNAME,
                            subject: `Invitación para chatear en BayApp de parte de ${currentUserName}`,
                            html: `
                                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #f8fafc;">
                                    <div style="text-align: center; margin-bottom: 20px;">
                                        <h1 style="color: #00a884; margin: 0;">BayApp</h1>
                                        <p style="color: #64748b; font-size: 14px; margin: 5px 0 0 0;">Mensajería instantánea</p>
                                    </div>
                                    <h2 style="color: #1e293b; font-size: 18px;">¡Hola!</h2>
                                    <p style="color: #334155; font-size: 15px; line-height: 1.5;">Tu amigo <strong>${currentUserName}</strong> (${currentUserEmail}) te ha invitado a conversar en BayApp.</p>
                                    <p style="color: #334155; font-size: 15px; line-height: 1.5;">Para poder ver sus mensajes y chatear, por favor crea una cuenta en nuestra plataforma haciendo clic en el siguiente botón:</p>
                                    <div style="text-align: center; margin: 30px 0;">
                                        <a href="${registrationUrl}" style="background-color: #00a884; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Registrarme en BayApp</a>
                                    </div>
                                    <p style="color: #64748b; font-size: 12px; line-height: 1.5; border-top: 1px solid #e2e8f0; padding-top: 15px;">Si no solicitaste esto o no conoces a esta persona, por favor ignora este correo electrónico.</p>
                                </div>
                            `
                        });

                        return res.status(200).json({
                            ok: true,
                            status: 200,
                            invited: true,
                            message: "El usuario no tiene una cuenta. Se le ha enviado un correo electrónico de invitación."
                        });
                    }
                    finalRecipientId = recipientUser._id;
                } else {
                    const recipientUser = await User.findOne({ nickname: searchQuery });
                    if (!recipientUser) {
                        throw new ServerError("No se encontro ningun usuario con ese nickname", 404);
                    }
                    finalRecipientId = recipientUser._id;
                }
            }

            if (currentUserId.toString() === finalRecipientId.toString()) {
                throw new ServerError("No puedes iniciar un chat contigo mismo", 400);
            }

            let chat = await Chat.findOne({
                type: 'direct',
                "participants.user": { $all: [currentUserId, finalRecipientId] }
            }).populate('participants.user', 'name nickname avatar description email');

            if (!chat) {
                chat = new Chat({
                    type: 'direct',
                    participants: [
                        { user: currentUserId, role: "user" },
                        { user: finalRecipientId, role: "user" }
                    ]
                });
                await chat.save();
                chat = await Chat.findById(chat._id).populate(
                    'participants.user', 'name nickname avatar description email'
                );
            }

            res.status(200).json({
                ok: true,
                status: 200,
                invited: false,
                data: chat
            });
        }
        catch (error) {
            next(error);
        }
    }


    async createGroupChat(req, res, next) {
        try {
            const currentUserId = req.user.user_id
            const { name, description, avatar } = req.body
            let participantIds = req.body.participantIds

            if (typeof participantIds === 'string') {
                try {
                    participantIds = JSON.parse(participantIds);
                } catch (e) {
                    // Fallback
                }
            }

            let avatarUrl = avatar;
            if (req.file) {
                avatarUrl = req.file.path;
            }

            if (!name) {
                throw new ServerError("El nombre del grupo es Obligatorio", 400)
            }
            const participants = [{
                user: currentUserId,
                role: 'admin',
                invitationStatus: 'accepted',
                joinedAt: new Date(),
            }];

            if (Array.isArray(participantIds)) {
                participantIds.forEach(id => {
                    if (id !== currentUserId) {
                        participants.push({
                            user: id,
                            role: "user",
                            invitationStatus: 'pending',
                            invitedBy: currentUserId,
                            joinedAt: new Date()
                        });
                    }
                })
            }

            const newGroup = new Chat({
                type: 'group',
                name,
                description: description || "",
                avatar: avatarUrl || "https://i.pinimg.com/736x/29/cc/01/29cc01e24775d80b5b2bba62557f84ec.jpg",
                participants
            });
            await newGroup.save();

            const populateGroup = await Chat.findById(newGroup._id).populate(
                'participants.user', 'name nickname avatar description email'
            );

            res.status(201).json({
                ok: true,
                status: 201,
                data: populateGroup
            });
        }
        catch (error) {
            next(error);
        }
    }

    async inviteToGroup(req, res, next) {
        try {

            const currentUserId = req.user.user_id;
            const { chat_id } = req.params;
            const { userToInvite } = req.body;

            if (!userToInvite) {
                throw new ServerError("Debe proporcionar el id del usuario a invitar", 400);
            }

            const chat = await Chat.findById(chat_id);
            if (!chat) {
                throw new ServerError("Chat grupal no encontrado", 404);
            }
            if (chat.type !== "group") {
                throw new ServerError("El chat no es un grupo", 400);
            }

            const requester = chat.participants.find(p => p.user.toString() === currentUserId);

            if (!requester || requester.role !== 'admin') {
                throw new ServerError("No tienes permiso para invitar usuarios a este chat", 403);
            }

            const isAlreadyMember = chat.participants.some(p => p.user.toString() === userToInvite)
            if (isAlreadyMember) {
                throw new ServerError("El usuario ya es un miembro de este grupo", 400);
            }

            chat.participants.push({
                user: userToInvite,
                role: 'user',
                invitationStatus: 'pending',
                invitedBy: currentUserId,
                joinedAt: new Date()
            });

            await chat.save();
            const updateChat = await Chat.findById(chat_id).populate("participants.user", "name nickname avatar description email");

            res.status(200).json({
                ok: true,
                status: 200,
                data: updateChat
            });


        }
        catch (error) {
            next(error);
        }
    }

    async acceptInvitation(req, res, next) {
        try {
            const currentUserId = req.user.user_id;
            const { chat_id, user_id } = req.params;

            if (currentUserId !== user_id) {
                throw new ServerError("No puedes aceptar una invitación enviada a otro usuario", 403);
            }

            const chat = await Chat.findById(chat_id);
            if (!chat) {
                throw new ServerError("El chat no existe o ya ha sido eliminado", 404);
            }
            if (chat.type !== "group") {
                throw new ServerError("El chat no es un grupo", 400);
            }

            const userToInvite = chat.participants.find(p => p.user.toString() === user_id);
            if (!userToInvite) {
                throw new ServerError("No fuiste invitado a este grupo", 403);
            }

            if (userToInvite.invitationStatus !== "pending") {
                throw new ServerError("Ya has aceptado o rechazado esta invitación", 400);
            }

            userToInvite.invitationStatus = "accepted";
            userToInvite.joinedAt = new Date();
            await chat.save();

            res.status(200).json({
                ok: true,
                status: 200,
                data: chat
            });
        }
        catch (error) {
            next(error);
        }
    }

    async rejectInvitation(req, res, next) {
        try {
            const currentUserId = req.user.user_id;
            const { chat_id, user_id } = req.params;

            if (currentUserId !== user_id) {
                throw new ServerError("No puedes rechazar una invitación enviada a otro usuario", 403);
            }

            const chat = await Chat.findById(chat_id);
            if (!chat) {
                throw new ServerError("El chat no existe o ya ha sido eliminado", 404);
            }
            if (chat.type !== "group") {
                throw new ServerError("El chat no es un grupo", 400);
            }

            const userToInvite = chat.participants.find(p => p.user.toString() === user_id);
            if (!userToInvite) {
                throw new ServerError("No fuiste invitado a este grupo", 403);
            }

            if (userToInvite.invitationStatus !== "pending") {
                throw new ServerError("Ya has aceptado o rechazado esta invitación", 400);
            }

            userToInvite.invitationStatus = "rejected";
            await chat.save();

            res.status(200).json({
                ok: true,
                status: 200,
                data: chat
            });
        }
        catch (error) {
            next(error);
        }
    }

    async removeFromGroup(req, res, next) {
        try {
            const currentUserId = req.user.user_id;
            const { chat_id, user_id } = req.params;

            const chat = await Chat.findById(chat_id);
            if (!chat) {
                throw new ServerError("Grupo no encontrado", 404)
            }
            if (chat.type !== 'group') {
                throw new ServerError("Este chat no es un grupo", 400);
            }

            const requester = chat.participants.find(p => p.user.toString() === currentUserId);
            if (!requester || requester.role !== 'admin') {
                throw new ServerError("No tienes permisos para eliminar miembros de este grupo", 403);
            }

            const memberIndex = chat.participants.findIndex(p => p.user.toString() === user_id);
            if (memberIndex === -1) {
                throw new ServerError("El usuario a eliminar no pertenece a este grupo", 404);
            }
            if (currentUserId === user_id) {
                throw new ServerError("No puedes eliminarte a ti mismo de un grupo. Utiliza la opción de abandonar", 400);
            }

            chat.participants.splice(memberIndex, 1);
            await chat.save();
            const updatedChat = await Chat.findById(chat_id)
                .populate("participants.user", "name nickname avatar description email");

            res.status(200).json({
                ok: true,
                status: 200,
                data: updatedChat
            });
        }
        catch (error) {
            next(error);
        }
    }

    async leaveGroup(req, res, next) {
        try {
            const currentUserId = req.user.user_id;
            const { chat_id } = req.params;
            const chat = await Chat.findById(chat_id);
            if (!chat) {
                throw new ServerError("Grupo no encontrado", 404);
            }
            if (chat.type !== 'group') {
                throw new ServerError("Este chat no es un grupo", 400);
            }

            const leavingMember = chat.participants.find(p => p.user.toString() === currentUserId);

            if (!leavingMember) {
                throw new ServerError("No eres miembro de este grupo", 400);
            }

            const remainingParticipants = chat.participants.filter(p => p.user.toString() !== currentUserId);

            if (remainingParticipants.length === 0) {
                await Chat.findByIdAndDelete(chat_id);
                return res.status(200).json({
                    ok: true,
                    status: 200,
                    message: "Grupo abandonado y eliminado al quedar vacío."
                });
            }
            if (leavingMember.role === 'admin') {
                const hasAnotherAdmin = remainingParticipants.some(p => p.role === 'admin');


                if (!hasAnotherAdmin) {

                    const acceptedRemaining = remainingParticipants.filter(p => p.invitationStatus === 'accepted');

                    if (acceptedRemaining.length > 0) {
                        acceptedRemaining.sort((a, b) => new Date(a.joinedAt) - new Date(b.joinedAt));
                        acceptedRemaining[0].role = 'admin';
                    } else {
                        remainingParticipants.sort((a, b) => new Date(a.joinedAt) - new Date(b.joinedAt));
                        remainingParticipants[0].role = 'admin';
                    }
                }
            }

            chat.participants = remainingParticipants;
            await chat.save();

            res.status(200).json({
                ok: true,
                status: 200,
                message: "Has abandonado el grupo exitosamente."
            });
        }
        catch (error) {
            next(error);
        }
    }

    async updateGroupDetails(req, res, next) {
        try {
            const currentUserId = req.user.user_id;
            const { chat_id } = req.params;
            const { name, description, avatar } = req.body;
            let avatarUrl = avatar;
            if (req.file) {
                avatarUrl = req.file.path;
            }
            const chat = await Chat.findById(chat_id);
            if (!chat) {
                throw new ServerError("Grupo no encontrado", 404);
            }
            if (chat.type !== 'group') {
                throw new ServerError("Este chat no es un grupo", 400);
            }
            const isAdmin = chat.participants.find(p => p.user.toString() === currentUserId && p.role === 'admin');
            if (!isAdmin) {
                throw new ServerError("No tienes permisos para actualizar los detalles del grupo", 403);
            }
            if (!name) {
                throw new ServerError("El nombre del grupo es obligatorio", 400);
            }
            chat.name = name;
            chat.description = description;
            if (avatarUrl !== undefined) {
                chat.avatar = avatarUrl;
            }

            await chat.save();
            const updatedChat = await Chat.findById(chat_id)
                .populate("participants.user", "name nickname avatar description email");
            res.status(200).json({
                ok: true,
                status: 200,
                data: updatedChat
            });
        }
        catch (error) {
            next(error);
        }
    }
}

export default new ChatController();