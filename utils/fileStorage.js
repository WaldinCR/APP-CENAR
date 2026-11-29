const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const UPLOADS_DIR = path.join(PUBLIC_DIR, 'uploads');

const SIGNATURES = {
    'image/jpeg': {
        extension: '.jpg',
        matches: buffer => buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
    },
    'image/png': {
        extension: '.png',
        matches: buffer => buffer.subarray(0, 8).equals(
            Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
        )
    },
    'image/webp': {
        extension: '.webp',
        matches: buffer =>
            buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
            buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    }
};

async function saveImage(file, folder) {
    const signature = SIGNATURES[file?.mimetype];

    if (!signature || !signature.matches(file.buffer)) {
        const error = new Error('Solo se permiten imagenes JPG, PNG y WEBP.');
        error.status = 415;
        throw error;
    }

    const directory = path.join(UPLOADS_DIR, folder);
    const fileName = `${crypto.randomUUID()}${signature.extension}`;

    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(path.join(directory, fileName), file.buffer);

    return `/uploads/${folder}/${fileName}`;
}

async function deleteImage(publicPath) {
    if (typeof publicPath !== 'string' || !publicPath.startsWith('/uploads/')) {
        return;
    }

    const target = path.join(PUBLIC_DIR, publicPath);

    if (!target.startsWith(UPLOADS_DIR + path.sep)) {
        return;
    }

    await fs.unlink(target).catch(() => {});
}

module.exports = {
    saveImage,
    deleteImage
};
