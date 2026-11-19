import { Request, Response } from "express";
import mongoose from "mongoose";

export const getHealth = (_req: Request, res: Response): void => {
    res.status(200).json({ status: "ok", uptime: process.uptime(), timestamp: new Date() });
};

export const getHealthLive = (_req: Request, res: Response): void => {
    res.status(200).json({
        status: "ok",
        live: true,
        uptime: process.uptime(),
        timestamp: new Date(),
    });
};

export const getHealthReady = (_req: Request, res: Response): void => {
    const stateMap: Record<number, string> = {
        0: "disconnected",
        1: "connected",
        2: "connecting",
        3: "disconnecting",
        99: "uninitialized",
    };
    const dbState = mongoose.connection.readyState;
    const dbStatus = stateMap[dbState] || "unknown";

    if (dbState === 1) {
        res.status(200).json({
            status: "ok",
            ready: true,
            database: dbStatus,
            uptime: process.uptime(),
            timestamp: new Date(),
        });
    } else {
        res.status(503).json({
            status: "degraded",
            ready: false,
            database: dbStatus,
            uptime: process.uptime(),
            timestamp: new Date(),
        });
    }
};
