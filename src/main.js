import ENVIRONMENT from './config/environment.config.js';
import connectMongoDB from './config/mongoDB.config.js';
import express from 'express';
import authRouter from './routes/auth.router.js';
import errorHandling from './middlewares/errorHandling.middleware.js';
import mailTransporter from './config/mail.config.js';
import statusRouter from './routes/status.router.js';
import cors from 'cors';
import ServerError from './helpers/serverError.helper.js';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './config/swagger.config.js';
import auditContextMiddleware from './middlewares/auditContext.middleware.js';
import chatRouter from './routes/chat.router.js';
import messageRouter from './routes/message.router.js';

connectMongoDB()

const app = express();

app.use(
    '/docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec)
)


const blockedOrigins = [
    'https://google.com',
    'http://google.com',
    'https://facebook.com',
    'http://facebook.com',
]

app.use(
    cors({
        origin: (origin, callback) => {
            if (blockedOrigins.includes(origin)) {

                callback(new ServerError('Tu origen está bloqueado', 403))
            }
            else if (!origin && ENVIRONMENT.MODE == 'dev') {

                callback(null, true)
            }
            else {

                callback(null, true)
            }
        }
    })
);

app.use(express.json({ limit: '5gb' }));

app.use(auditContextMiddleware)

app.use(async (req, res, next) => {
    try {
        await connectMongoDB();
        next();
    } catch (error) {
        next(new ServerError(`Error de conexión a la base de datos: ${error.message}`, 500));
    }
});

app.use('/api/status', statusRouter);
app.use('/api/auth', authRouter);
app.use('/api/chats', chatRouter);
app.use('/api/messages', messageRouter);


app.use(errorHandling);


app.listen(ENVIRONMENT.PORT, () => {
    console.log(`Servidor escuchando en el puerto ${ENVIRONMENT.PORT}`)
})