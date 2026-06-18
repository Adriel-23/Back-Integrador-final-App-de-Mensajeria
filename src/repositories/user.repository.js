import User from "../models/user.model.js";

class UserRepository {
    async registerUser(userData) {
        try {
            const newUser = new User(userData)
            await newUser.save()
            return newUser
        }
        catch (error) {
            throw new Error(`Error al registrar el usuario: ${error.message}`);
        }
    }
    async findUserByEmail(email) {
        try {
            const foundUser = await User.findOne({ email })
            return foundUser
        }
        catch (error) {
            throw new Error('Error al buscar el usuario por email: ' + error.message)
        }
    }
    async findUserById(user_id) {
        try {
            const foundUser = await User.findById(user_id)
            return foundUser
        }
        catch (error) {
            throw new Error('Error al buscar el usuario por ID: ' + error.message)
        }
    }

    async updateById(user_id, updateData) {
        try {
            const updatedUser = await User.findByIdAndUpdate(user_id, updateData, { returnDocument: 'after' })
            return updatedUser
        }
        catch (error) {
            throw new Error('Error al actualizar el usuario: ' + error.message)
        }
    }

    async findUserByNickname(nickname) {
        try {
            const foundUser = await User.findOne({ nickname })
            return foundUser
        }
        catch (error) {
            throw new Error('Error al buscar el usuario por nickname: ' + error.message)
        }
    }

}

export default new UserRepository();