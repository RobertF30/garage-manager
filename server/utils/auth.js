import jwt from "jsonwebtoken";

export const generateToken = (user) => {
    return jwt.sign(
        {
            id: user.id,
            email: user.email,
            role: user.role.name.toLowerCase(),
            permissions: user.role.permissions.map(p => p.permission.name)
        },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );
};