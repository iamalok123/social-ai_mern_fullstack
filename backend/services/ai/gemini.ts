import { GoogleGenAI } from "@google/genai";

/** "latest" names follow Google's releases, so a retired version cannot silently switch AI off again. */
const DEFAULT_MODELS = ["gemini-flash-latest", "gemini-flash-lite-latest"];
const TIMEOUT_MS = 30 * 1000;

/** Models that no longer exist, so they are tried only once per server start. */
const retiredModels = new Set<string>();

export class AiUnavailableError extends Error {
    constructor() {
        super("The AI is busy right now. Please try again in a minute.");
        this.name = "AiUnavailableError";
    }
}

export const hasAiKey = (): boolean => Boolean(process.env.GEMINI_API_KEY);

const modelsToTry = (): string[] =>
    Array.from(new Set([process.env.GEMINI_MODEL, ...DEFAULT_MODELS].filter(Boolean) as string[]))
        .filter((model) => !retiredModels.has(model));

/** Reads the first JSON value in a reply, with or without a code fence around it. */
export const parseJson = (text: string): any => {
    const match = text.match(/[[{][\s\S]*[\]}]/);
    if (!match) throw new Error("No JSON in the reply");
    return JSON.parse(match[0]);
};

/**
 * Asks the models in turn. `read` turns the reply into a result and throws or returns null when the
 * reply is unusable, in which case the next model is tried.
 */
export const askAi = async <T>(prompt: string, read: (text: string) => T | null, json = true): Promise<T> => {
    if (!hasAiKey()) throw new AiUnavailableError();
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

    for (const model of modelsToTry()) {
        try {
            const response = await ai.models.generateContent({
                model,
                contents: prompt,
                config: {
                    abortSignal: AbortSignal.timeout(TIMEOUT_MS),
                    ...(json ? { responseMimeType: "application/json" } : {})
                }
            });
            const result = read(response.text?.trim() ?? "");
            if (result) return result;
            console.warn(`⚠️ [AI] ${model} gave an unusable reply, trying the next model`);
        } catch (err: any) {
            if (err?.status === 404) retiredModels.add(model);
            console.warn(`⚠️ [AI] ${model} failed (${err?.status || err?.name || "error"}), trying the next model`);
        }
    }
    throw new AiUnavailableError();
};
