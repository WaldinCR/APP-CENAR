const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const mongoose = require('mongoose');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const UPLOADS_DIR = path.join(PUBLIC_DIR, 'uploads');
const BUCKET_NAME = 'uploads';
const UPLOAD_PATH = /^\/[a-z0-9-]+\/[a-z0-9-]+\.(jpg|png|webp)$/i;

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

// Las imágenes se guardan en MongoDB (GridFS) para que no se pierdan al reiniciar o redesplegar
function getBucket() {
    return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
        bucketName: BUCKET_NAME
    });
}

async function saveImage(file, folder) {
    const signature = SIGNATURES[file?.mimetype];

    if (!signature || !signature.matches(file.buffer)) {
        const error = new Error('Solo se permiten imagenes JPG, PNG y WEBP.');
        error.status = 415;
        throw error;
    }

    const fileName = `${folder}/${crypto.randomUUID()}${signature.extension}`;

    await new Promise((resolve, reject) => {
        getBucket()
            .openUploadStream(fileName, {
                metadata: { contentType: file.mimetype }
            })
            .once('finish', resolve)
            .once('error', reject)
            .end(file.buffer);
    });

    return `/uploads/${fileName}`;
}

async function deleteImage(publicPath) {
    if (typeof publicPath !== 'string' || !publicPath.startsWith('/uploads/')) {
        return;
    }

    const fileName = publicPath.slice('/uploads/'.length);
    const bucket = getBucket();
    const files = await bucket.find({ filename: fileName }).toArray();

    await Promise.all(
        files.map(stored => bucket.delete(stored._id).catch(() => {}))
    );

    const target = path.join(PUBLIC_DIR, publicPath);

    if (target.startsWith(UPLOADS_DIR + path.sep)) {
        await fs.unlink(target).catch(() => {});
    }
}

async function serveUpload(req, res, next) {
    if (!['GET', 'HEAD'].includes(req.method) || !UPLOAD_PATH.test(req.path)) {
        return next();
    }

    try {
        const bucket = getBucket();
        const [stored] = await bucket
            .find({ filename: req.path.slice(1) })
            .limit(1)
            .toArray();

        if (!stored) {
            return next();
        }

        res.set({
            'Content-Type': stored.metadata?.contentType || 'application/octet-stream',
            'Content-Length': stored.length,
            'Cache-Control': 'public, max-age=31536000, immutable'
        });

        if (req.method === 'HEAD') {
            return res.end();
        }

        bucket
            .openDownloadStream(stored._id)
            .once('error', next)
            .pipe(res);
    } catch (error) {
        next(error);
    }
}

module.exports = {
    saveImage,
    deleteImage,
    serveUpload
};
