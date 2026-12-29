export function resolveAvatarUrl(imgName) {
    if (!imgName || typeof imgName !== "string") return "";

    const raw = imgName.trim();
    if (!raw) return "";

    // Data URLs already include content and should be used as-is.
    if (raw.startsWith("data:")) return raw;

    let url = raw;
    if (url.startsWith("//")) {
        url = `https:${url}`;
    }

    // Google avatars often come with tiny default sizes; request a larger one.
    if (url.includes("googleusercontent.com")) {
        url = url.replace(/=s\d+-c$/, "=s256-c");
        url = url.replace(/([?&])sz=\d+/, "$1sz=256");
    }

    return url;
}

// Keep the upload below the API's 1 MiB multipart limit.
const MAX_UPLOAD_BYTES = 1_000_000;
const MAX_AVATAR_SIDE = 480;

export async function prepareAvatarUpload(selection) {
    let file = selection;
    if (typeof selection === "string") {
        const response = await fetch(selection);
        if (!response.ok) {
            throw new Error("Não foi possível carregar esta foto. Escolha outra opção.");
        }
        const image = await response.blob();
        file = new File([image], "avatar", { type: image.type });
    }

    if (file.size <= MAX_UPLOAD_BYTES) return file;

    const url = URL.createObjectURL(file);
    try {
        const image = new Image();
        image.src = url;
        try {
            await image.decode();
        } catch {
            throw new Error("Não foi possível abrir esta foto. Tente enviar um arquivo JPG, PNG ou WebP.");
        }

        const scale = Math.min(1, MAX_AVATAR_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);

        const resized = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
        if (!resized || resized.size > MAX_UPLOAD_BYTES) {
            throw new Error("Não foi possível reduzir esta foto. Escolha uma imagem menor.");
        }
        const extension = resized.type === "image/webp" ? "webp" : "png";
        return new File([resized], `avatar.${extension}`, { type: resized.type });
    } finally {
        URL.revokeObjectURL(url);
    }
}
