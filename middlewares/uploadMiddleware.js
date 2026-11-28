const multer = require('multer');

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp'
    ];

    if (!allowedTypes.includes(file.mimetype)) {
        const error = new Error(
            'Solo se permiten imagenes JPG, PNG y WEBP.'
        );

        error.status = 415;

        return cb(error);
    }

    cb(null, true);
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 15,
        fieldSize: 16 * 1024,
        parts: 16
    }
});

module.exports = upload;