import { Request, Response } from "express";
import axios from "axios";
import { User } from "../models/User.js";
import bcrypt from 'bcrypt';
import jwt from "jsonwebtoken";
import { AuthRequest } from "../middlewares/authMiddleware.js";


const generateToken = (id: string) => {
    return jwt.sign({id}, process.env.JWT_SECRET as string, {expiresIn: "30d"});
}


// Register User
// POST /api/auth/register
export const registerUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password || typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
            res.status(400).json({ message: "Please provide valid string fields for name, email, and password." });
            return;
        }

        if (password.length < 6) {
            res.status(400).json({ message: "Password must be at least 6 characters." });
            return;
        }

        const normalizedEmail = email.trim().toLowerCase();
        const userExists = await User.findOne({ email: normalizedEmail });

        if (userExists) {
            res.status(400).json({ message: "User already exists." });
            return;
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            authProvider: "email"
        });

        if (user) {
            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                picture: user.picture,
                authProvider: user.authProvider || "email",
                token: generateToken(user._id.toString())
            });
        } else {
            res.status(400).json({ message: "Invalid user data" });
        }
    }
    catch (error: any) {
        res.status(500).json({ message: error?.message || "Internal Server Error" });
    }
}


// Login User
// POST /api/auth/login
export const loginUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;

        if (!email || !password || typeof email !== "string" || typeof password !== "string") {
            res.status(400).json({ message: "Please provide valid email and password strings." });
            return;
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await User.findOne({ email: normalizedEmail });

        if (user && user.password && (await bcrypt.compare(password, user.password))) {
            res.status(200).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                picture: user.picture,
                authProvider: user.authProvider || "email",
                token: generateToken(user._id.toString())
            });
        } else if (user && user.authProvider === "google" && !user.password) {
            res.status(400).json({ message: "This account uses Google Sign-In. Please sign in with Google." });
            return;
        } else {
            res.status(401).json({ message: "Invalid email or password." });
            return;
        }
    }
    catch (error: any) {
        res.status(500).json({ message: error?.message || "Internal Server Error" });
    }
}


// Google Authentication (Login / Register)
// POST /api/auth/google
export const googleAuth = async (req: Request, res: Response): Promise<void> => {
    try {
        const { credential, name: rawName, email: rawEmail, picture: rawPicture } = req.body;

        let email: string = "";
        let name: string | undefined = rawName;
        let picture: string | undefined = rawPicture;

        if (credential) {
            try {
                // Verify Google ID Token against Google's OAuth2 tokeninfo API
                const googleResponse = await axios.get("https://oauth2.googleapis.com/tokeninfo", {
                    params: { id_token: credential }
                });

                const payload = googleResponse.data;
                if (!payload || !payload.email) {
                    res.status(401).json({ message: "Invalid Google credential token." });
                    return;
                }

                // Verify audience if GOOGLE_CLIENT_ID is configured
                const googleClientId = process.env.GOOGLE_CLIENT_ID;
                if (googleClientId && payload.aud !== googleClientId) {
                    console.warn(`⚠️ [AUTH] Google Client ID mismatch: expected ${googleClientId}, received ${payload.aud}`);
                    res.status(401).json({ message: "Google credential audience mismatch." });
                    return;
                }

                email = payload.email;
                name = payload.name || payload.given_name || name;
                picture = payload.picture || picture;
            } catch (err: any) {
                const errorMsg = err?.response?.data?.error_description || err?.response?.data?.error || err?.message || "Token verification failed";
                console.error("Google Token Verification Error:", errorMsg);
                res.status(401).json({ message: `Google authentication failed: ${errorMsg}` });
                return;
            }
        } else if (rawEmail && (process.env.NODE_ENV === "test" || !process.env.GOOGLE_CLIENT_ID)) {
            // Development / Test fallback when credential is not supplied
            email = rawEmail;
        } else {
            res.status(400).json({ message: "Google credential token is required." });
            return;
        }

        const normalizedEmail = email.trim().toLowerCase();
        const emailUsername = normalizedEmail.split("@")[0];
        const formattedEmailName = emailUsername
            ? emailUsername.replace(/[._]/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase())
            : "Google User";
        const targetName = name || formattedEmailName;

        let user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            user = await User.create({
                name: targetName,
                email: normalizedEmail,
                picture,
                authProvider: "google"
            });
        } else {
            let isModified = false;

            // Update user name if generic, missing, or updated via Google
            if (targetName && user.name !== targetName) {
                user.name = targetName;
                isModified = true;
            }

            if (picture && user.picture !== picture) {
                user.picture = picture;
                isModified = true;
            }

            if (!user.authProvider || user.authProvider === "email") {
                user.authProvider = "google";
                isModified = true;
            }

            if (isModified) {
                await user.save();
            }
        }

        res.status(200).json({
            _id: user._id,
            name: user.name,
            email: user.email,
            picture: user.picture,
            authProvider: user.authProvider || "google",
            token: generateToken(user._id.toString())
        });
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Google Authentication Failed" });
    }
}


// Change Password (for Email/Password accounts)
// PUT /api/auth/change-password
export const changePassword = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword || typeof currentPassword !== "string" || typeof newPassword !== "string") {
            res.status(400).json({ message: "Please provide both current and new password strings." });
            return;
        }

        if (newPassword.length < 6) {
            res.status(400).json({ message: "New password must be at least 6 characters." });
            return;
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            res.status(404).json({ message: "User not found." });
            return;
        }

        if (user.authProvider === "google" || !user.password) {
            res.status(400).json({ message: "Password change is not available for accounts authenticated with Google." });
            return;
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            res.status(400).json({ message: "Incorrect current password." });
            return;
        }

        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);
        await user.save();

        res.status(200).json({ message: "Password updated successfully!" });
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Failed to change password." });
    }
}