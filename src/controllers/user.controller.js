import userRepository from "../repositories/user.repository.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import authService from "../services/auth.service.js";
import ENVIRONMENT from "../config/environment.config.js";
import mailTransporter from "../config/mail.config.js";
import ServerError from "../helpers/serverError.helper.js";
import crypto from "crypto";
import User from "../models/user.model.js";

class userController {
    async registerUser(req, res, next) {
        try {
            const { name, email, password, nickname } = req.body
            const userData = await authService.validateRegister(name, email, password, nickname)

            const hashedPassword = await bcrypt.hash(userData.password, 12)

            const newUserData = {
                name: userData.name,
                email: userData.email,
                password: hashedPassword,
                nickname: userData.nickname
            }
            const newUser = await userRepository.registerUser(newUserData)

            const verificationToken = jwt.sign(
                {
                    email: newUser.email,
                },
                ENVIRONMENT.JWT_SECRET_KEY
            )

            await mailTransporter.sendMail(
                {
                    to: email,
                    from: ENVIRONMENT.MAIL_USERNAME,
                    subject: 'Verificación de correo electrónico',
                    html: `
                        <h1>Hola, ${newUser.name}</h1>
                        <p>Por favor, verifica tu correo electrónico haciendo clic en "Verificar"</p>
                        <a href="${ENVIRONMENT.URL_BACKEND}/api/auth/verify-email?verificationToken=${verificationToken}">Verificar correo electrónico</a>
                    `
                }
            )

            res.status(201).json(newUser)
        }
        catch (error) {
            next(error);
        }
    }

    async loginUser(req, res, next) {
        try {
            const { email, password } = req.body
            const authToken = await authService.validateLogin(email, password)
            res.status(200).send({
                ok: true,
                status: 200,
                message: 'Inicio de sesión exitoso',
                data: {
                    authToken: authToken
                }
            });
        }
        catch (error) {
            next(error);
        }
    }
    async verifyEmail(req, res, next) {
        try {
            const { verificationToken } = req.query
            if (!verificationToken) {
                throw new ServerError('Token de verificación no proporcionado', 400)
            }
            const payload = jwt.verify(verificationToken, ENVIRONMENT.JWT_SECRET_KEY)
            const { email } = payload
            const userFound = await userRepository.findUserByEmail(email)
            if (!userFound) {
                throw new ServerError('Usuario no encontrado', 404)
            }
            await userRepository.updateById(userFound._id, { email_verified: true })
            return res.redirect(`${ENVIRONMENT.URL_FRONTEND}/login?verified=true`)
        }
        catch (error) {
            if (error instanceof jwt.JsonWebTokenError) {
                return next(new ServerError('Token de verificación inválido', 401))
            }
            next(error);
        }
    }
    async forgotPassword(req, res, next) {
        try {
            const { email } = req.body
            const user = await userRepository.findUserByEmail(email)
            if (!user) {
                return res.status(200).json({
                    ok: true,
                    status: 200,
                    message: 'Si el correo está registrado, recibirás un mensaje de recuperación.'
                });
            }
            const resetToken = crypto.randomBytes(32).toString('hex')
            const resetExpires = Date.now() + 1 * 60 * 60 * 1000
            await userRepository.updateById(user._id, {
                resetPasswordToken: resetToken,
                resetPasswordExpires: resetExpires
            })
            const resetUrl = `${ENVIRONMENT.URL_FRONTEND}/reset-password?token=${resetToken}`
            await mailTransporter.sendMail({
                to: email,
                from: ENVIRONMENT.MAIL_USERNAME,
                subject: 'Recuperar contraseña',
                html: `
                    <h1>Hola, ${user.name}</h1>
                    <p>Por favor, haz clic en el siguiente enlace para restablecer tu contraseña:</p>
                    <a href="${resetUrl}">Restablecer contraseña</a>
                    <p>Este enlace expirará en 1 hora.</p>
                    <p>Si no solicitaste el restablecimiento de contraseña, por favor ignora este correo.</p>
                `
            })
            res.status(200).send({
                ok: true,
                status: 200,
                message: 'Si el correo está registrado, recibirás un mensaje de recuperación.'
            })
        }
        catch (error) {
            next(error);
        }
    }

    async resetPassword(req, res, next) {
        try {
            const { token, newPassword } = req.body
            if (!token || !newPassword) {
                throw new ServerError('Token y nueva contraseña son requeridos', 400)
            }
            const userFound = await User.findOne({
                resetPasswordToken: token,
                resetPasswordExpires: { $gte: Date.now() }
            })
            if (!userFound) {
                throw new ServerError('Token de recuperación inválido o expirado', 400)
            }

            const hashedPassword = await bcrypt.hash(newPassword, 12)
            await userRepository.updateById(userFound._id, {
                password: hashedPassword,
                resetPasswordToken: undefined,
                resetPasswordExpires: undefined
            });

            res.status(200).send({
                ok: true,
                status: 200,
                message: 'Contraseña restablecida exitosamente'
            })
        }
        catch (error) {
            next(error);
        }
    }

    async updateProfile(req, res, next) {
        try {
            const currentUserId = req.user.user_id;
            const { nickname, description } = req.body;
            let avatarUrl = req.body.avatar;

            if (req.file) {
                avatarUrl = req.file.path;
            }

            const updatedUser = await userRepository.updateById(currentUserId, {
                nickname,
                description,
                avatar: avatarUrl
            });

            res.status(200).json({
                ok: true,
                status: 200,
                message: "Perfil actualizado exitosamente",
                data: {
                    nickname: updatedUser.nickname,
                    description: updatedUser.description,
                    avatar: updatedUser.avatar
                }
            });
        } catch (error) {
            next(error);
        }
    }

    async getProfile(req, res, next) {
        try {
            const currentUserId = req.user.user_id;
            const user = await userRepository.findUserById(currentUserId);
            if (!user) {
                throw new ServerError("Usuario no encontrado", 404);
            }
            res.status(200).json({
                ok: true,
                status: 200,
                data: {
                    _id: user._id,
                    name: user.name,
                    email: user.email,
                    nickname: user.nickname,
                    description: user.description,
                    avatar: user.avatar
                }
            });
        } catch (error) {
            next(error);
        }
    }


}


export default new userController();