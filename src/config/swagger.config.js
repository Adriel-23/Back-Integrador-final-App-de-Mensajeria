import swaggerJSDoc from "swagger-jsdoc";
import ENVIRONMENT from "./environment.config.js";

const options = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "BayApp API (WhatsApp Clone)",
            version: "1.0.0",
            description: "API para mensajería instantánea uno a uno, salas grupales con administración de roles y asistente integrado con Inteligencia Artificial.",
        },
        servers: [
            {
                url: `http://localhost:${ENVIRONMENT.PORT || 3000}`,
                description: "Servidor de desarrollo local"
            }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Ingresa el token JWT obtenido del login en formato: Bearer <token>"
                }
            }
        }
    },
    apis: [
        "./src/routes/*.js",
    ]
}

const swaggerSpec = swaggerJSDoc(options);
export default swaggerSpec;
