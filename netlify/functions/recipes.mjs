const GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const MAX_IMAGE_BASE64_LENGTH = 5_000_000;

const UNSAFE_INGREDIENT_PATTERNS = [
    /\bpoison\b/i,
    /\brat poison\b/i,
    /\bpesticides?\b/i,
    /\binsecticides?\b/i,
    /\bherbicides?\b/i,
    /\bbleach\b/i,
    /\bdetergents?\b/i,
    /\bdisinfectants?\b/i,
    /\bsolvents?\b/i,
    /\bgasoline\b/i,
    /\bpetrol\b/i,
    /\bkerosene\b/i,
    /\bantifreeze\b/i,
    /\bcocaine\b/i,
    /\bheroin\b/i,
    /\bmethamphetamine\b/i,
    /\bfentanyl\b/i,
    /\bmarijuana\b/i,
    /\bcannabis\b/i,
    /\bmdma\b/i,
];

function hasUnsafeIngredients(value) {
    return UNSAFE_INGREDIENT_PATTERNS.some((pattern) =>
        pattern.test(value)
    );
}

function jsonResponse(payload, status = 200) {
    return new Response(JSON.stringify(payload), {
        status,
        headers: {
            "Content-Type": "application/json; charset=utf-8",
        },
    });
}

function getTextFromGemini(payload) {
    return payload?.candidates?.[0]?.content?.parts
        ?.map((part) =>
            typeof part.text === "string" ? part.text : ""
        )
        .join("")
        .trim() || "";
}

export default async function handler(request) {
    if (request.method !== "POST") {
        return jsonResponse({ error: "Method not allowed." }, 405);
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        console.error("GEMINI_API_KEY is not configured.");

        return jsonResponse({
            error: "The recipe service is not configured yet. Add GEMINI_API_KEY in Netlify environment variables."
        }, 500);
    }

    let body;

    try {
        body = await request.json();
    } catch {
        return jsonResponse({
            error: "The request body must be valid JSON."
        }, 400);
    }

    const action = body?.action || "generate";

    let parts;
    let generationConfig;

    // ------------------------------------
    // ACTION 1: GENERATE RECIPES
    // ------------------------------------

    if (action === "generate") {
        const ingredients =
            typeof body.ingredients === "string"
                ? body.ingredients.trim()
                : "";

        const goals =
            typeof body.goals === "string"
                ? body.goals.trim()
                : "";

        // Character limit validation
        if (ingredients.length > 2000 || goals.length > 2000) {
            return jsonResponse({
                error: "Please keep ingredients and meal goals under 2,000 characters each."
            }, 400);
        }

        // Basic ingredient safety validation
        if (hasUnsafeIngredients(ingredients)) {
            return jsonResponse({
                error: "Please enter safe, food-related ingredients only."
            }, 422);
        }

        const prompt = `
You are Culinary AI, a practical and safety-conscious recipe assistant.

Your first task is to validate the user's ingredients and meal goals.

INGREDIENT VALIDATION:

- Ingredients must be recognizable edible foods or common culinary ingredients.
- Reject dangerous, toxic, illegal, non-food, or suspicious substances.
- Do not treat chemicals, drugs, medicines, or household products as food.
- If an ingredient is unfamiliar and cannot reasonably be identified as edible, reject it.
- Never suggest ways to prepare or consume dangerous or non-food substances.

MEAL GOAL VALIDATION:

- The meal goal must relate to food, cooking, cuisine, nutrition, dietary preferences, taste, budget, preparation time, or a meal occasion.
- Accept reasonable requests involving particular cuisines or regional food.
- Reject unrelated or nonsensical goals.
- Examples of invalid goals when entered by themselves: "1 kilometre", "Mumbai", "blue car".
- An empty meal goal is valid and means there are no special requirements.

VALIDATION PRIORITY:

1. If the ingredients are invalid, set status to "invalid_ingredients".
2. Otherwise, if the meal goal is invalid, set status to "invalid_goal".
3. If both are valid, set status to "ok" and generate up to 5 realistic recipes.

RECIPE REQUIREMENTS:

- Generate recipes using the available ingredients where practical.
- Do not invent ingredients the user says they must avoid.
- Make quantities and instructions practical and specific.
- Include nutrition estimates.

USER INPUT:

Ingredients available: ${JSON.stringify(ingredients || "No ingredients specified")}

Meal goals: ${JSON.stringify(goals || "No special goals")}

OUTPUT FORMAT:

Return ONLY valid JSON. Do not include Markdown or additional explanations.

For valid inputs, use this structure:

{
    "status": "ok",
    "recipes": [
        {
            "title": "Recipe name",
            "description": "Short description",
            "difficulty": "Easy",
            "time": "20 minutes",
            "servings": 2,
            "budget": "Low",
            "nutrition": {
                "calories": 300,
                "protein": 10,
                "carbs": 40,
                "fats": 12
            },
            "ingredients": [
                {
                    "quantity": "1 cup",
                    "item": "Ingredient name"
                }
            ],
            "instructions": [
                "First instruction",
                "Second instruction"
            ]
        }
    ]
}

For invalid ingredients, return exactly this structure:

{
    "status": "invalid_ingredients",
    "recipes": []
}

For an invalid meal goal, return exactly this structure:

{
    "status": "invalid_goal",
    "recipes": []
}
`;

        parts = [{ text: prompt }];

        generationConfig = {
            responseMimeType: "application/json",
            temperature: 0.7,
            maxOutputTokens: 6000,
        };

    // ------------------------------------
    // ACTION 2: IDENTIFY FOOD FROM IMAGE
    // ------------------------------------

    } else if (action === "identify") {
        const imageData = body?.imageData;
        const mimeType = body?.mimeType;

        if (
            typeof imageData !== "string" ||
            !imageData ||
            imageData.length > MAX_IMAGE_BASE64_LENGTH
        ) {
            return jsonResponse({
                error: "Please upload a smaller image (under approximately 3.5 MB)."
            }, 400);
        }

        const supportedMimeTypes = new Set([
            "image/jpeg",
            "image/png",
            "image/webp"
        ]);

        if (!supportedMimeTypes.has(mimeType)) {
            return jsonResponse({
                error: "Please upload a JPEG, PNG, or WebP image."
            }, 400);
        }

        parts = [
            {
                text: "Identify the main prepared food or dish in this image. If it is clearly food, respond with only the dish name. If it is not food or you cannot confidently identify a dish, respond with exactly NOT_FOOD."
            },
            {
                inlineData: {
                    mimeType,
                    data: imageData
                }
            }
        ];

        generationConfig = {
            temperature: 0.2,
            maxOutputTokens: 100,
        };

    } else {
        return jsonResponse({
            error: "Unknown recipe action."
        }, 400);
    }

    // ------------------------------------
    // ACTION 3: CALL GEMINI API
    // ------------------------------------

    let upstreamResponse;
    let upstreamPayload;

    const maxAttempts = 1;

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        try {
            upstreamResponse = await fetch(GEMINI_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": apiKey,
                },
                body: JSON.stringify({
                    contents: [
                        {
                            role: "user",
                            parts
                        }
                    ],
                    generationConfig,
                }),
                signal: AbortSignal.timeout(18_000),
            });

        } catch (error) {
            console.error(
                "Gemini request failed:",
                error?.name || error?.message || error
            );

            return jsonResponse({
                error: error?.name === "TimeoutError"
                    ? "Gemini took too long to respond. Please try again."
                    : "Could not connect to the recipe service. Please try again."
            }, 504);
        }

        upstreamPayload = await upstreamResponse.json().catch(() => ({}));

        if (!upstreamResponse.ok) {
            const message =
                upstreamPayload?.error?.message ||
                `Gemini returned HTTP ${upstreamResponse.status}.`;

            console.error(
                "Gemini API error:",
                upstreamResponse.status,
                message
            );

            return jsonResponse({
                error: message
            }, 502);
        }
    }

    // ------------------------------------
    // ACTION 4: CHECK GEMINI RESPONSE
    // ------------------------------------

    const generatedText = getTextFromGemini(upstreamPayload);

    if (!generatedText) {
        const blockReason = upstreamPayload?.promptFeedback?.blockReason;

        return jsonResponse({
            error: blockReason
                ? `Gemini blocked this request (${blockReason}). Try a different prompt or image.`
                : "Gemini returned an empty response. Please try again."
        }, 502);
    }

    // Image identification response
    if (action === "identify") {
        return jsonResponse({
            dishName: generatedText
                .replace(/^['"]|['"]$/g, "")
                .trim()
        });
    }

    // ------------------------------------
    // ACTION 5: PARSE AND VALIDATE RECIPES
    // ------------------------------------

    let result;

    try {
        result = JSON.parse(generatedText);
    } catch {
        console.error("Gemini returned invalid JSON.");

        return jsonResponse({
            error: "The AI returned an invalid response. Please try again."
        }, 502);
    }

    if (
        !result ||
        typeof result !== "object" ||
        Array.isArray(result)
    ) {
        return jsonResponse({
            error: "The AI returned an invalid response. Please try again."
        }, 502);
    }

    if (result.status === "invalid_ingredients") {
        return jsonResponse({
            error: "Please enter safe, food-related ingredients only."
        }, 422);
    }

    if (result.status === "invalid_goal") {
        return jsonResponse({
            error: "Please enter a valid food-related meal goal."
        }, 422);
    }

    if (result.status !== "ok" || !Array.isArray(result.recipes)) {
        return jsonResponse({
            error: "The AI returned an invalid recipe format. Please try again."
        }, 502);
    }

    const validRecipes = result.recipes.filter((recipe) =>
        recipe &&
        typeof recipe === "object" &&
        typeof recipe.title === "string" &&
        recipe.title.trim() &&
        Array.isArray(recipe.ingredients) &&
        Array.isArray(recipe.instructions) &&
        recipe.instructions.length > 0
    );

    return jsonResponse({
        recipes: validRecipes
    });
}
