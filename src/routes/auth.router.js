import userController from "../controllers/user.controller.js";
import express from 'express';
import authLimiterMiddleware from "../middlewares/authLimiter.middleware.js";
import { verifyAuthTokenMiddleware } from "../middlewares/auth.middleware.js";
import upload from '../config/cloudinary.config.js';



const authRouter = express.Router();

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: "Registro, inicio de sesión y verificación de usuarios"
 */

/**
 *  @swagger
 *  /api/auth/login:
 *     post:
 *      tags:
 *        - Auth
 *      summary: "Login de usuario"
 *      description: "Recibe las credenciales de un usuario y devuelve un token de autenticación (JWT) si las credenciales son correctas."
 *      requestBody:
 *        required: true
 *        content:
 *          application/json:
 *            schema:
 *              type: object
 *              properties:
 *                email:
 *                  type: string
 *                  description: "Correo electrónico del usuario"
 *                  example: "juan.perez@example.com"
 *                password:
 *                  type: string
 *                  description: "Contraseña en texto plano"
 *                  example: "123456"
 *      responses:
 *        200:
 *          description: "Login exitoso"
 *          content:
 *            application/json:
 *              example:
 *                {
 *                  "ok": true,
 *                  "status": 200,
 *                  "message": "Inicio de sesión exitoso",
 *                  "data": {
 *                      "authToken": ""
 *                  }
 *                }
 *        400:
 *          description: "Faltan campos obligatorios (email o contraseña)"
 *        401:
 *          description: "Credenciales incorrectas o correo electrónico no verificado"
 *        500:
 *          description: "Error interno del servidor"
 */
authRouter.post(
    '/login',
    authLimiterMiddleware,
    userController.loginUser
)

/**
 *  @swagger
 *  /api/auth/register:
 *    post:
 *      tags:
 *        - Auth
 *      summary: "Registro de un nuevo usuario"
 *      description: "Crea un nuevo usuario en la base de datos, hashea su contraseña, y le envía un correo electrónico con un token JWT para verificar su dirección de email."
 *      requestBody:
 *        required: true
 *        content:
 *          application/json:
 *            schema:
 *              type: object
 *              properties:
 *                name:
 *                  type: string
 *                  description: "Nombre completo del usuario"
 *                  example: "Juan Perez"
 *                email:
 *                  type: string
 *                  description: "Correo electrónico del usuario"
 *                  example: "juan.perez@example.com"
 *                password:
 *                  type: string
 *                  description: "Contraseña en texto plano"
 *                  example: "123456"
 *      responses:
 *        201:
 *          description: "Usuario registrado exitosamente"
 *        400:
 *          description: "Error de validación (faltan campos o el email ya está registrado)"
 *        500:
 *          description: "Error interno del servidor"
 */
authRouter.post(
    '/register',
    userController.registerUser
)

/**
 *  @swagger
 *  /api/auth/verify-email:
 *    get:
 *      tags:
 *        - Auth
 *      summary: "Verificar dirección de correo electrónico"
 *      description: "Recibe un token de verificación JWT a través de la query string y actualiza el estado de verificación del usuario en la base de datos."
 *      parameters:
 *        - in: query
 *          name: verificationToken
 *          schema:
 *            type: string
 *          required: true
 *          description: "Token JWT generado al momento del registro"
 *      responses:
 *        200:
 *          description: "Correo electrónico verificado exitosamente"
 *          content:
 *            application/json:
 *              example:
 *                {
 *                  "ok": true,
 *                  "status": 200,
 *                  "message": "Correo electrónico verificado exitosamente"
 *                }
 *        400:
 *          description: "No se proporcionó el token de verificación"
 *        401:
 *          description: "Token de verificación inválido o expirado"
 *        404:
 *          description: "El usuario correspondiente al token no fue encontrado"
 *        500:
 *          description: "Error interno del servidor"
 */
authRouter.get(
    '/verify-email',
    userController.verifyEmail
)

/**
 *  @swagger
 *  /api/auth/forgot-password:
 *    post:
 *      tags:
 *        - Auth
 *      summary: "Solicitar recuperación de contraseña"
 *      description: "Recibe el correo electrónico del usuario y, si está registrado, genera un token temporal de recuperación y envía un correo electrónico con el enlace para restablecer la contraseña."
 *      requestBody:
 *        required: true
 *        content:
 *          application/json:
 *            schema:
 *              type: object
 *              properties:
 *                email:
 *                  type: string
 *                  description: "Correo electrónico del usuario"
 *                  example: "juan.perez@example.com"
 *      responses:
 *        200:
 *          description: "Si el correo está registrado, se enviará el mensaje de recuperación."
 *          content:
 *            application/json:
 *              example:
 *                {
 *                  "ok": true,
 *                  "status": 200,
 *                  "message": "Si el correo está registrado, recibirás un mensaje de recuperación."
 *                }
 *        500:
 *          description: "Error interno del servidor"
 */
authRouter.post(
    '/forgot-password',
    userController.forgotPassword
)

/**
 *  @swagger
 *  /api/auth/reset-password:
 *    post:
 *      tags:
 *        - Auth
 *      summary: "Restablecer contraseña"
 *      description: "Permite establecer una nueva contraseña utilizando el token de recuperación generado previamente y enviado por correo."
 *      requestBody:
 *        required: true
 *        content:
 *          application/json:
 *            schema:
 *              type: object
 *              properties:
 *                token:
 *                  type: string
 *                  description: "Token de recuperación recibido en el enlace de correo"
 *                  example: "a1b2c3d4e5f6..."
 *                newPassword:
 *                  type: string
 *                  description: "Nueva contraseña del usuario"
 *                  example: "nuevaContrasena123"
 *      responses:
 *        200:
 *          description: "Contraseña restablecida exitosamente"
 *          content:
 *            application/json:
 *              example:
 *                {
 *                  "ok": true,
 *                  "status": 200,
 *                  "message": "Contraseña restablecida exitosamente"
 *                }
 *        400:
 *          description: "Token inválido/expirado o campos faltantes"
 *        500:
 *          description: "Error interno del servidor"
 */
authRouter.post(
    '/reset-password',
    userController.resetPassword
)

authRouter.get(
    '/profile',
    verifyAuthTokenMiddleware(),
    userController.getProfile
)

/**
 *  @swagger
 *  /api/auth/profile:
 *    put:
 *      tags:
 *        - Auth
 *      summary: "Actualizar perfil de usuario"
 *      description: "Permite al usuario autenticado modificar su nickname, descripción y foto de avatar."
 *      security:
 *        - bearerAuth: []
 *      requestBody:
 *        required: true
 *        content:
 *          application/json:
 *            schema:
 *              type: object
 *              properties:
 *                nickname:
 *                  type: string
 *                  description: "Nuevo alias o apodo del usuario"
 *                  example: "juanito_perez"
 *                description:
 *                  type: string
 *                  description: "Nueva descripción personal o estado"
 *                  example: "¡Hola! Estoy usando BayApp."
 *                avatar:
 *                  type: string
 *                  description: "URL de la nueva foto de perfil"
 *                  example: "https://ejemplo.com/avatar.jpg"
 *      responses:
 *        200:
 *          description: "Perfil actualizado exitosamente"
 *          content:
 *            application/json:
 *              example:
 *                {
 *                  "ok": true,
 *                  "status": 200,
 *                  "message": "Perfil actualizado exitosamente",
 *                  "data": {
 *                    "nickname": "juanito_perez",
 *                    "description": "¡Hola! Estoy usando BayApp.",
 *                    "avatar": "https://ejemplo.com/avatar.jpg"
 *                  }
 *                }
 *        401:
 *          description: "No autorizado (Token faltante o inválido)"
 *        500:
 *          description: "Error interno del servidor"
 */
authRouter.put(
    '/profile',
    verifyAuthTokenMiddleware(),
    upload.single('avatar'),
    userController.updateProfile
)



export default authRouter; 