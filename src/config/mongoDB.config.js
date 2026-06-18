import mongoose from "mongoose";
import ENVIRONMENT from "./environment.config.js";

let cachedConnection = null;

async function connectMongoDB() {
    if (cachedConnection && mongoose.connection.readyState === 1) {
        return cachedConnection;
    }
    if (mongoose.connection.readyState === 2) {
        console.log('Conexión a MongoDB en curso, esperando...');
        await new Promise((resolve) => mongoose.connection.once('connected', resolve));
        return mongoose.connection;
    }

    try {
        const uri = ENVIRONMENT.MONGO_DB_URI;
        const dbName = ENVIRONMENT.MONGO_DB_NAME;

        if (!uri || !dbName) {
            throw new Error("MONGO_DB_URI o MONGO_DB_NAME no están definidos en las variables de entorno.");
        }

        const fullUri = uri.endsWith('/') ? `${uri}${dbName}` : `${uri}/${dbName}`;

        console.log('Iniciando conexión a MongoDB...');

        mongoose.set('bufferCommands', false);

        const conn = await mongoose.connect(fullUri, {
            serverSelectionTimeoutMS: 5000
        });

        cachedConnection = conn;
        console.log('Exito, MongoDB conectado');
        return conn;
    }
    catch (error) {
        console.error('Hubo un error al conectarse con MongoDB:', error.message);
        throw error;
    }
}

export default connectMongoDB;
