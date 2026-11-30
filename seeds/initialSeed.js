require('../config/env');

const bcrypt = require('bcryptjs');

const {
    User,
    ROLES
} = require('../models');

const {
    connectDatabase,
    disconnectDatabase
} = require('../config/db');

const {
    getItbis
} = require('../services/configurationService');

async function seedAdmin() {
    const existingAdmin = await User.findOne({
        role: ROLES.ADMIN,
        isDefault: true
    });

    if (existingAdmin) {
        console.log('El administrador predeterminado ya existe.');
        return;
    }

    const password = process.env.SEED_ADMIN_PASSWORD;

    if (
        !password ||
        password.length < 8 ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        throw new Error(
            'Configure SEED_ADMIN_PASSWORD con una contraseña de al menos 8 caracteres y hasta 72 bytes.'
        );
    }

    const hashedPassword = await bcrypt.hash(
        password,
        12
    );

    await User.create({
        firstName: 'Administrador',
        lastName: 'Principal',
        userName: 'admin',
        email: 'admin@example.test',
        phone: '8095550100',
        password: hashedPassword,
        role: ROLES.ADMIN,
        isActive: true,
        isDefault: true
    });

    console.log('Administrador predeterminado creado.');
}

async function runSeed() {
    try {
        await connectDatabase();

        await seedAdmin();

        await getItbis();

        console.log('Configuracion inicial completada.');

    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;

    } finally {
        await disconnectDatabase();
    }
}

runSeed();